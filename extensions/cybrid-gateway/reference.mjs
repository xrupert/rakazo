// Generic reference adapter. No network, credentials, or customer data.
const id = s => typeof s === "string" && /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(s);
const fail = m => { throw new Error(m); };
const kinds = ["order.created","order.updated","inventory.updated","invoice.updated","campaign.updated"];
export function routeEvent(p,e) {
  if (!p || p.role !== "event_ingest" || !["tenantId","organizationId","spaceId","chiefId"].every(k=>id(p[k]))) fail("unauthorized");
  const fields=["eventId","type","resourceId","revision","occurredAt"];
  if (!e || Object.getPrototypeOf(e)!==Object.prototype || Object.keys(e).length!==fields.length || !fields.every(k=>Object.hasOwn(e,k))) fail("invalid event");
  if (!id(e.eventId)||!id(e.resourceId)||!kinds.includes(e.type)||!Number.isSafeInteger(e.revision)||e.revision<1||typeof e.occurredAt!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(e.occurredAt)||!Number.isFinite(Date.parse(e.occurredAt))) fail("invalid event");
  const event=Object.freeze(Object.fromEntries(fields.map(k=>[k,e[k]])));
  return Object.freeze({tenantId:p.tenantId,organizationId:p.organizationId,spaceId:p.spaceId,chiefId:p.chiefId,event,dedupeKey:JSON.stringify([p.tenantId,e.eventId]),streamKey:JSON.stringify([p.tenantId,e.type.split(".")[0],e.resourceId])});
}
// Reference only. Production requires a durable transaction and outbox.
export function acceptEvent(state,r) {
  const existing=state.events.get(r.dedupeKey);
  if(existing){if(JSON.stringify(existing.event)!==JSON.stringify(r.event))fail("event id conflict");return "duplicate";}
  if(r.event.revision<=(state.revisions.get(r.streamKey)||0))return "stale";
  state.events.set(r.dedupeKey,r);state.revisions.set(r.streamKey,r.event.revision);return "accepted";
}
export function answerDecision(p,d,i) {
  if(!p||p.role!=="owner"||!id(p.userId)||p.tenantId!==d.tenantId)fail("unauthorized");
  if(!i||Object.keys(i).length!==3||!["decisionId","choiceId","expectedVersion"].every(k=>Object.hasOwn(i,k))||i.decisionId!==d.id||!id(i.choiceId))fail("invalid decision");
  if(d.status==="answered"){if(d.choiceId===i.choiceId&&d.answeredBy===p.userId&&i.expectedVersion===d.version-1)return d;fail("already answered");}
  if(d.status!=="pending"||i.expectedVersion!==d.version||!d.choices.includes(i.choiceId))fail("stale or invalid choice");
  return {...d,status:"answered",choiceId:i.choiceId,answeredBy:p.userId,version:d.version+1};
}
