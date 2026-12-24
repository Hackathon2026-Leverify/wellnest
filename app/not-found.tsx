import Link from "next/link";
export default function NotFound() {
  return (
    <div className="card max-w-xl">
      <h1>There's no page here</h1>
      <p className="mt-3">The address may have changed. Everything is reachable from your dashboard.</p>
      <Link className="btn btn-main mt-5" href="/">Go to My Dashboard</Link>
    </div>
  );
}
