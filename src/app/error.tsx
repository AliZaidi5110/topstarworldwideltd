"use client";
export default function ErrorPage({reset}:{reset:()=>void}) { return <div className="wrap py-20"><h1>Something went wrong</h1><button className="under mt-5" onClick={reset}>Try again</button></div>; }
