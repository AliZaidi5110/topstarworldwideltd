import Image from "next/image";

type GalleryPhoto = {
 id: string;
 image: string;
 alt: string;
 title?: string;
 category?: string;
 beforeImage?: string | null;
};

export function PhotoGallery({items,grouped=false}:{items:GalleryPhoto[];grouped?:boolean}) {
 const categories=grouped ? [...new Set(items.map(item=>item.category || "More from the salon"))] : [""];
 return <div className="space-y-12">{categories.map(category=>{
  const photos=grouped ? items.filter(item=>(item.category || "More from the salon")===category) : items;
  return <section key={category} aria-label={category || "Featured gallery photos"}>
   {category && <h2 className="mb-6">{category}</h2>}
   <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{photos.map(item=><figure key={item.id} className="min-w-0 overflow-hidden rounded-card border border-black/10 bg-paper">
    {item.beforeImage && <div className="relative aspect-[4/5]"><Image src={item.beforeImage} alt={"Before styling: "+item.alt} fill sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" className="object-contain"/></div>}
    <a href={item.image} target="_blank" rel="noreferrer" aria-label={"View full photo: "+(item.title || item.alt)} className="group relative block aspect-[4/5] focus-visible:outline-4 focus-visible:outline-moss focus-visible:-outline-offset-4">
     <Image src={item.image} alt={item.alt} fill sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" className="object-contain transition-transform duration-300 motion-safe:group-hover:scale-[1.02]"/>
    </a>
    <figcaption className="border-t border-black/10 px-5 py-4"><p className="font-semibold">{item.title || item.alt}</p><p className="mt-1 text-sm opacity-70">Select photo to view larger</p></figcaption>
   </figure>)}</div>
  </section>;
 })}</div>;
}
