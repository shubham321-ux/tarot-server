'use client';
export default function Error({ reset }) {
  return (
    <div className="container section-xl center stack-lg"><h1>Something went wrong</h1><p className="lead center-x">Please try again in a moment.</p>
      <div><button className="btn btn-primary" onClick={() => reset()}>Try again</button></div></div>
  );
}
