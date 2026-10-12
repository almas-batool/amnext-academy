"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type Plan = { slug: string; name: string; price: number; courseDifficulties: string[]; monthlyCodingSessions: number; mentorshipSessions: number; active: boolean };
type Course = { id: string; title: string; category: string };
type Offer = { id: string; name: string; certId: string | null; certification?: { title: string } | null; category: string | null; difficulty: string | null; percentOff: number | null; fixedPrice: number | null; startsAt: string; endsAt: string | null; active: boolean };
const levels = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
const levelLabels: Record<string, string> = { BEGINNER: "Basic", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" };

export function PlanAdmin() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const [pr, or] = await Promise.all([fetch("/api/admin/plans"), fetch("/api/admin/offers")]);
    const p = await pr.json(); const o = await or.json();
    if (!pr.ok || !or.ok) throw new Error(p.error || o.error || "Unable to load data");
    setPlans(p.data.map((v: any) => ({ ...v, price: Number(v.price) })));
    setOffers(o.data.map((v: any) => ({ ...v, percentOff: v.percentOff == null ? null : Number(v.percentOff), fixedPrice: v.fixedPrice == null ? null : Number(v.fixedPrice) })));
    setCourses(o.courses); setCategories(o.categories);
  }
  useEffect(() => { load().catch((e) => setMessage(e.message)); }, []);

  async function savePlan(plan: Plan) {
    const res = await fetch("/api/admin/plans", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(plan) });
    const json = await res.json(); if (!res.ok) throw new Error(json.error || "Unable to save plan");
    setMessage(`${plan.name} saved.`);
  }
  async function createOffer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage("");
    const form = event.currentTarget; const values = new FormData(form); const target = String(values.get("target"));
    const body = { name: values.get("name"), certId: target === "course" ? values.get("certId") : null, category: target === "category" ? values.get("category") : null, difficulty: target === "level" ? values.get("difficulty") : null, percentOff: values.get("percentOff"), fixedPrice: values.get("fixedPrice"), startsAt: values.get("startsAt"), endsAt: values.get("endsAt") };
    const res = await fetch("/api/admin/offers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json(); if (!res.ok) { setMessage(json.error || "Unable to create offer"); return; }
    form.reset(); setMessage("Offer created."); await load();
  }
  async function saveOffer(offer: Offer, body: Record<string, unknown>) {
    const res = await fetch(`/api/admin/offers/${offer.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json(); if (!res.ok) throw new Error(json.error || "Unable to update offer");
    setMessage("Offer updated."); await load();
  }

  return <div className="max-w-6xl space-y-8">
    <header><h1 className="text-3xl font-bold">Plans & Offers</h1><p className="mt-1 text-muted-foreground">Manage the four fixed-price plans, course access, coding sessions, and course discounts.</p></header>
    {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    <section className="space-y-4"><h2 className="text-xl font-semibold">Membership plans</h2><div className="grid gap-4 lg:grid-cols-2">
      {plans.map((plan) => <form key={plan.slug} className="space-y-4 rounded-xl border border-border bg-card p-5" onSubmit={(e) => { e.preventDefault(); savePlan(plan).catch((err) => setMessage(err.message)); }}>
        <div className="flex items-center justify-between"><h3 className="text-lg font-semibold">{plan.name}</h3><label className="flex gap-2 text-sm"><input type="checkbox" checked={plan.active} onChange={(e) => setPlans((all) => all.map((v) => v.slug === plan.slug ? { ...v, active: e.target.checked } : v))} />For sale</label></div>
        <label className="block text-sm">Plan name<input className="mt-1 w-full rounded border bg-background p-2" value={plan.name} onChange={(e) => setPlans((all) => all.map((v) => v.slug === plan.slug ? { ...v, name: e.target.value } : v))} /></label>
        <label className="block text-sm">Fixed price (USD)<input type="number" className="mt-1 w-full rounded border bg-muted p-2" value={plan.price} readOnly /></label>
        <fieldset><legend className="mb-2 text-sm">Included course levels</legend><div className="flex flex-wrap gap-4">{levels.map((level) => <label key={level} className="flex gap-2 text-sm"><input type="checkbox" checked={plan.courseDifficulties.includes(level)} onChange={(e) => setPlans((all) => all.map((v) => v.slug === plan.slug ? { ...v, courseDifficulties: e.target.checked ? [...v.courseDifficulties, level] : v.courseDifficulties.filter((x) => x !== level) } : v))} />{levelLabels[level]}</label>)}</div></fieldset>
        <label className="block text-sm">Coding sessions/month (-1 = unlimited)<input type="number" min="-1" step="1" className="mt-1 w-full rounded border bg-background p-2" value={plan.monthlyCodingSessions} onChange={(e) => setPlans((all) => all.map((v) => v.slug === plan.slug ? { ...v, monthlyCodingSessions: Number(e.target.value) } : v))} /></label>
        <label className="block text-sm">Mentorship sessions<input type="number" min="0" step="1" className="mt-1 w-full rounded border bg-background p-2" value={plan.mentorshipSessions} onChange={(e) => setPlans((all) => all.map((v) => v.slug === plan.slug ? { ...v, mentorshipSessions: Number(e.target.value) } : v))} /></label>
        <Button type="submit">Save plan</Button>
      </form>)}
    </div></section>
    <section className="grid gap-6 xl:grid-cols-2">
      <form onSubmit={createOffer} className="space-y-4 rounded-xl border border-border bg-card p-5"><h2 className="text-xl font-semibold">Create offer</h2>
        <label className="block text-sm">Offer name<input name="name" required className="mt-1 w-full rounded border bg-background p-2" /></label>
        <label className="block text-sm">Target<select name="target" className="mt-1 w-full rounded border bg-background p-2"><option value="all">All courses</option><option value="category">Category</option><option value="level">Course level (Basic / Intermediate / Advanced)</option><option value="course">Specific course</option></select></label>
        <label className="block text-sm">Course<select name="certId" className="mt-1 w-full rounded border bg-background p-2"><option value="">Choose a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
        <label className="block text-sm">Category<select name="category" className="mt-1 w-full rounded border bg-background p-2"><option value="">Choose a category</option>{categories.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label className="block text-sm">Course level<select name="difficulty" className="mt-1 w-full rounded border bg-background p-2"><option value="">Choose a level</option>{levels.map((v) => <option key={v} value={v}>{levelLabels[v]}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-3"><label className="text-sm">Percent off<input name="percentOff" type="number" min="0" max="100" step="0.01" className="mt-1 w-full rounded border bg-background p-2" /></label><label className="text-sm">Fixed final price<input name="fixedPrice" type="number" min="0" step="0.01" className="mt-1 w-full rounded border bg-background p-2" /></label></div>
        <div className="grid grid-cols-2 gap-3"><label className="text-sm">Starts<input name="startsAt" type="datetime-local" required className="mt-1 w-full rounded border bg-background p-2" /></label><label className="text-sm">Ends (optional)<input name="endsAt" type="datetime-local" className="mt-1 w-full rounded border bg-background p-2" /></label></div>
        <p className="text-xs text-muted-foreground">Create course or category discounts, including 100% free offers. Set a percentage or custom final price and choose an active date range.</p><Button type="submit">Create offer</Button>
      </form>
      <div className="space-y-3"><h2 className="text-xl font-semibold">Existing offers</h2>{offers.map((offer) => <details key={offer.id} className="rounded-lg border border-border bg-card p-4"><summary className="cursor-pointer"><span className="font-medium">{offer.name}</span><span className="ml-2 text-xs text-muted-foreground">{offer.certification?.title ?? offer.category ?? (offer.difficulty ? levelLabels[offer.difficulty] : "All courses")} · {offer.active ? "Active" : "Inactive"}</span></summary>
        <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const target = String(f.get("target")); saveOffer(offer, { name: f.get("name"), certId: target === "course" ? f.get("certId") : null, category: target === "category" ? f.get("category") : null, difficulty: target === "level" ? f.get("difficulty") : null, percentOff: f.get("percentOff"), fixedPrice: f.get("fixedPrice"), startsAt: f.get("startsAt"), endsAt: f.get("endsAt") }).catch((err) => setMessage(err.message)); }}>
          <label className="block text-sm">Name<input name="name" defaultValue={offer.name} className="mt-1 w-full rounded border bg-background p-2" /></label>
          <label className="block text-sm">Target<select name="target" defaultValue={offer.certId ? "course" : offer.category ? "category" : offer.difficulty ? "level" : "all"} className="mt-1 w-full rounded border bg-background p-2"><option value="all">All courses</option><option value="category">Category</option><option value="level">Course level</option><option value="course">Specific course</option></select></label>
          <label className="block text-sm">Course<select name="certId" defaultValue={offer.certId ?? ""} className="mt-1 w-full rounded border bg-background p-2"><option value="">Choose a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
          <label className="block text-sm">Category<select name="category" defaultValue={offer.category ?? ""} className="mt-1 w-full rounded border bg-background p-2"><option value="">Choose a category</option>{categories.map((v) => <option key={v}>{v}</option>)}</select></label>
          <label className="block text-sm">Course level<select name="difficulty" defaultValue={offer.difficulty ?? ""} className="mt-1 w-full rounded border bg-background p-2"><option value="">Choose a level</option>{levels.map((v) => <option key={v} value={v}>{levelLabels[v]}</option>)}</select></label>
          <div className="grid grid-cols-2 gap-3"><label className="text-sm">Percent<input name="percentOff" type="number" min="0" max="100" step="0.01" defaultValue={offer.percentOff ?? ""} className="mt-1 w-full rounded border bg-background p-2" /></label><label className="text-sm">Fixed price<input name="fixedPrice" type="number" min="0" step="0.01" defaultValue={offer.fixedPrice ?? ""} className="mt-1 w-full rounded border bg-background p-2" /></label></div>
          <div className="grid grid-cols-2 gap-3"><label className="text-sm">Starts<input name="startsAt" type="datetime-local" defaultValue={new Date(offer.startsAt).toISOString().slice(0, 16)} className="mt-1 w-full rounded border bg-background p-2" /></label><label className="text-sm">Ends<input name="endsAt" type="datetime-local" defaultValue={offer.endsAt ? new Date(offer.endsAt).toISOString().slice(0, 16) : ""} className="mt-1 w-full rounded border bg-background p-2" /></label></div>
          <div className="flex gap-2"><Button type="submit">Save edits</Button><Button type="button" variant="outline" onClick={() => saveOffer(offer, { active: !offer.active }).catch((err) => setMessage(err.message))}>{offer.active ? "Disable" : "Enable"}</Button></div>
        </form>
      </details>)}{!offers.length && <p className="text-sm text-muted-foreground">No offers configured.</p>}</div>
    </section>
  </div>;
}
