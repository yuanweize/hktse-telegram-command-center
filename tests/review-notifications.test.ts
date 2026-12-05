import { describe, it, expect } from "vitest";
import {isRoute,eventMatches,prepareReview,createDispatcher,type Route,type Snapshot,type Event} from "../src/notifications/review-notifications.js";
const company="11111111-1111-4111-8111-111111111111", issue="22222222-2222-4222-8222-222222222222";
const route:Route={enabled:true,companyId:company,chatId:"-100123456789",topicId:3,publicUrl:"https://example.invalid"};
const ev:Event={companyId:company,entityId:issue,eventType:"issue.updated",payload:{status:"in_review",_previous:{status:"in_progress"},secret:"never send"}};
const snap:Snapshot={id:issue,companyId:company,identifier:"TEST-1",status:"in_review",statusVersion:5};
const notice=()=>prepareReview(route,ev,snap,true)!;
describe("review notification",()=>{
it("uses fixed summary, verified route and canonical issue link",()=>{const n=notice();expect(n.chatId).toBe(route.chatId);expect(n.topicId).toBe(3);expect(n.link).toBe("https://example.invalid/issues/"+issue);expect(n.text).not.toContain("never send");});
it("blocks disabled config, private chats, HTTP, URLs with credentials and invalid topics",()=>{for(const x of [{enabled:false},{chatId:"1234"},{chatId:-100123456789},{publicUrl:"http://example.invalid"},{publicUrl:"https://user:pass@example.invalid"},{topicId:0}])expect(isRoute({...route,...x})).toBe(false);});
it("rejects foreign event and foreign live snapshot",()=>{expect(eventMatches(route,{...ev,companyId:issue})).toBe(false);expect(prepareReview(route,ev,{...snap,companyId:issue},true)).toBeNull();});
it("suppresses stale status and resolved review",()=>{expect(prepareReview(route,ev,{...snap,status:"done"},true)).toBeNull();expect(prepareReview(route,ev,snap,false)).toBeNull();});
it("rejects malformed, hidden and unversioned issues",()=>{for(const x of [{identifier:"<script>"},{hiddenAt:"2026-01-01"},{statusVersion:undefined}])expect(prepareReview(route,ev,{...snap,...x},true)).toBeNull();});
it("only sends owner-action blocked notifications",()=>{const e={...ev,payload:{status:"blocked"}},s={...snap,status:"blocked"};expect(prepareReview(route,e,s,false)).toBeNull();expect(prepareReview(route,e,{...s,unblockDescriptor:{owner:"board"}},false)).not.toBeNull();});
it("ignores same-status update",()=>{expect(eventMatches(route,{...ev,payload:{status:"in_review",_previous:{status:"in_review"}}})).toBe(false);});
it("dedupes concurrent delivery and restart",async()=>{const db=new Map();let sends=0;const io={read:async(k:string)=>db.get(k)??null,write:async(k:string,v:unknown)=>{db.set(k,v)},send:async()=>++sends};const d=createDispatcher(io);expect(await Promise.all([d(notice()),d(notice())])).toEqual(["published","duplicate"]);expect(await createDispatcher(io)(notice())).toBe("duplicate");expect(sends).toBe(1);});
it("holds uncertain delivery without resend",async()=>{const db=new Map();let sends=0;const io={read:async(k:string)=>db.get(k)??null,write:async(k:string,v:unknown)=>{db.set(k,v)},send:async()=>{sends++;throw Error("timeout")}};expect(await createDispatcher(io)(notice())).toBe("uncertain");expect(await createDispatcher(io)(notice())).toBe("duplicate");expect(sends).toBe(1);});
it("never sends if durable claim fails",async()=>{let sends=0;const d=createDispatcher({read:async()=>null,write:async()=>{throw Error("db")},send:async()=>++sends});await expect(d(notice())).rejects.toThrow("db");expect(sends).toBe(0);});
});
