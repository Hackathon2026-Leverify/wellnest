"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card max-w-xl" role="alert">
      <h1>This page stopped working</h1>
      <p className="mt-3">Your saved activities and notes are still here. Try loading the page again.</p>
      <button className="btn btn-main mt-5" onClick={reset}>Load page again</button>
    </div>
  );
}
