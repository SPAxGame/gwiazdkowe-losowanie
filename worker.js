import { DurableObject } from "cloudflare:workers";
import { assign, encode, groupData } from "./docs/draw.js";

const lifetime = 60 * 86400 * 1000;
const encoder = new TextEncoder();
const hash = async text => new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
const valid = value => typeof value === "string" && /^[\w-]{43}$/.test(value);
const respond = (data, status=200) => Response.json(data, {
  status, headers:{"Cache-Control":"no-store", "X-Content-Type-Options":"nosniff"}
});

// Each group is a separate object. The group secret comes from the invitation,
// never from a hard-coded credential. Only the digest is used as the object ID.
export class Group extends DurableObject {
  async handle(action, ticket, input) {
    const key = await crypto.subtle.importKey("raw", await hash("group:"+ticket),
      "AES-GCM", false, ["encrypt","decrypt"]);
    const storage = this.ctx.storage;
    const save = async data => {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = await crypto.subtle.encrypt({name:"AES-GCM",iv},key,encoder.encode(JSON.stringify(data)));
      await storage.put("state",{iv,cipher});
    };
    // Keep the entire read/decrypt/claim/encrypt/write operation serialized.
    return this.ctx.blockConcurrencyWhile(async () => {
      const record = await storage.get("state");
      if (action==="create") {
        if (record) return {status:409};
        const expires = Date.now()+lifetime;
        const n = input.names.length;
        await storage.setAlarm(expires);
        await save({info:input,expires,plan:assign(n),owners:Array(n).fill(null)});
        return {ticket,expires};
      }
      if (!record) return {status:404};
      const raw = await crypto.subtle.decrypt({name:"AES-GCM",iv:record.iv},key,record.cipher);
      const state = JSON.parse(new TextDecoder().decode(raw));
      if (state.expires<=Date.now()) return {status:404};
      const {person,device}=input;
      const owner=encode(await hash("device:"+ticket+":"+device));
      const claimed=state.owners.indexOf(owner);
      if (action==="session") return {...state.info, mine:claimed};
      if (!Number.isInteger(person) || person<0 || person>=state.plan.length) return {status:400};
      if ((claimed!==-1 && claimed!==person) ||
          (state.owners[person] && state.owners[person]!==owner)) return {status:409};
      if (claimed===-1) {
        state.owners[person]=owner;
        await save(state);
      }
      return {gift:state.info.names[state.plan[person]]};
    });
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

export default {
  async fetch(request,env) {
    const {pathname,origin} = new URL(request.url);
    if (pathname==="/") {
      const page = await env.ASSETS.fetch(request);
      // Pages serves the same HTML without this attribute, enabling local links.
      return new HTMLRewriter().on("html",{element(el){el.setAttribute("data-shared","")}}).transform(page);
    }
    const action = /^\/api\/(create|session|draw)$/.exec(pathname)?.[1];
    if (!action || request.method!=="POST") return respond({},404);
    if (request.headers.get("Origin")!==origin ||
        request.headers.get("Content-Type")!=="application/json") return respond({},403);
    if (Number(request.headers.get("Content-Length")||Infinity)>8192) return respond({},413);
    const body = await request.json().catch(()=>null);
    let input, ticket;
    if (action==="create") {
      try {input=groupData(body)} catch {return respond({},400)}
      const ip=request.headers.get("CF-Connecting-IP") || "local";
      if (!(await env.NEW_GROUPS.limit({key:ip})).success) return respond({},429);
      ticket=encode(crypto.getRandomValues(new Uint8Array(32)));
    } else {
      if (!valid(body?.ticket) || !valid(body?.device)) return respond({},400);
      ticket=body.ticket;
      input={device:body.device,person:body.person};
    }
    const room=env.GROUPS.getByName(encode(await hash("id:"+ticket)));
    const result = await room.handle(action,ticket,input);
    return result.status ? respond({},result.status) : respond(result);
  }
};
