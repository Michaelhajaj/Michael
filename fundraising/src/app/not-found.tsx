import Link from "next/link";
export default function NotFound() {
  return <div className="section text-center"><h1 className="text-5xl font-black">404</h1><p className="mt-4 text-lg">הדף שחיפשתם לא נמצא.</p><Link href="/" className="btn btn-gold mt-8">לעמוד הבית</Link></div>;
}
