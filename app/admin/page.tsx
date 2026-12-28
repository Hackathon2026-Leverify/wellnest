import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/ui";
import { listParticipants } from "@/lib/server/admin";

export const metadata: Metadata = { title: "Participants" };

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function AdminPage() {
  const people = await listParticipants();
  if (!people) notFound();
  return (
    <>
      <PageHead title="Participants">Who has joined, and when they last signed in. Admins aren't listed.</PageHead>
      {people.length === 0 ? <p className="card">No participants yet. People appear here once they create an account.</p> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left">
            <thead><tr className="text-muted"><th scope="col" className="pb-3 pr-4 font-semibold">Name</th><th scope="col" className="pb-3 pr-4 font-semibold">Email</th><th scope="col" className="pb-3 font-semibold">Last sign-in</th></tr></thead>
            <tbody>
              {people.map((p) => (
                <tr key={p.id} className="border-t border-line"><td className="py-3 pr-4 font-semibold">{p.name}</td><td className="py-3 pr-4">{p.email}</td><td className="whitespace-nowrap py-3">{p.lastSignIn ? when(p.lastSignIn) : "Not yet"}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
