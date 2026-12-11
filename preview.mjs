import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { hairGallery, money, photos, sampleProducts, sampleServices } from "./src/lib/salon.ts";

import { navigation,topics } from "./src/lib/navigation.ts";

const port = Number(process.env.PORT || 3000);
const escape = value => value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
const groups = name => navigation.map(group=>`<details class="nav-group" name="${name}"><summary>${escape(group.name)}</summary><ul>${group.items.map(([label,url])=>`<li><a href="${escape(url)}">${escape(label)}</a></li>`).join("")}</ul></details>`).join("");
const nav = `<nav class="main-navigation" aria-label="Main navigation"><div class="desktop-groups">${groups("desktop-navigation")}</div><details class="mobile-groups"><summary>Menu</summary><div class="mobile-panel">${groups("mobile-navigation")}</div></details></nav>`;
const navigationStyles = readFileSync(new URL("./src/lib/navigation.css",import.meta.url),"utf8");
const image = (src, alt) => `<img src="${src.startsWith("/") ? src : src + "?auto=format&fit=crop&w=1200&q=82"}" alt="${alt}" onerror="this.hidden=true">`;
const button = (url, label, modifier = "") => `<a class="button ${modifier}" href="${url}">${label}</a>`;
const cards = (items, path) => `<div class="cards">${items.map(item => `<article><a href="${path}/${item.slug}"><div class="photo">${image(item.image, item.name + " inspiration")}</div><div class="card-body"><h3>${item.name}</h3><p>${item.duration ? item.duration + " min · " : ""}${money(item.price)}</p></div></a></article>`).join("")}</div>`;
const home = `
<section id="welcome" class="hero"><div class="hero-copy"><span class="eyebrow">Top Star Hair &amp; Beauty</span><h1>Great hair starts with your texture.</h1><p>Explore our hair and beauty services and find inspiration in the craft of African and Afro-diasporic hairstyling.</p><div class="actions">${button("/book","Book an appointment","light")}${button("/services","Explore services","hero-secondary")}</div></div><div class="hero-photo photo">${image(photos.hero,"Editorial portrait of a woman wearing long knotless braids")}</div></section>
<section id="featured-services" class="wrap space"><div class="section-title"><div><span class="eyebrow">The salon menu</span><h2>Find your next appointment</h2></div><a class="under" href="/services">View all services</a></div>${cards(sampleServices.slice(0,3),"/services")}</section>
<section class="green"><div class="wrap space split"><div><span class="eyebrow">Between appointments</span><h2>Salon care at home</h2><p>Explore styling and conditioning essentials for your routine.</p>${button("/shop","Shop haircare","light")}</div><ul class="products">${sampleProducts.map(item=>`<li><a href="/shop/${item.slug}"><span>${item.name}</span><span>${money(item.price)}</span></a></li>`).join("")}</ul></div></section>
<section class="blush"><div class="wrap space"><div class="section-title"><div><h2>Inspired by African hair artistry</h2><p>Braiding, natural texture and sculptural locs, shown in an editorial style gallery.</p></div><a class="under" href="/gallery">Visit the gallery</a></div><div class="cards portrait-grid">${hairGallery.map(item=>`<figure><div class="photo">${image(item.image,item.alt)}</div><figcaption>${item.title}</figcaption></figure>`).join("")}</div></div></section>
<section id="testimonials" class="wrap space"><h2>Testimonials</h2><p>Client testimonials will appear here once published.</p></section>
<section class="blush"><div class="wrap space"><h2>Visit Top Star</h2><p>Get in touch about appointments, consultations or product orders.</p><a class="under" href="/contact">Contact the salon</a></div></section>`;

const page = (heading, body) => `<section class="wrap space inner"><a class="under" href="/">Home</a><h1>${heading}</h1>${body}</section>`;
const detail = (item, path) => page(item.name,`<div class="split"><div><p>${item.description}</p><p><strong>${item.duration ? item.duration + " min · " : ""}${money(item.price)}</strong></p>${button(path === "services" ? "/book?service="+item.slug : "/shop",path === "services" ? "Book this service" : "Back to the shop")}</div><div class="photo gallery-photo">${image(item.image,item.name + " inspiration")}</div></div>`);
const pages = {
  "/": home,
  "/services": page("The salon menu", cards(sampleServices,"/services")),
  "/shop": page("Salon care shop", cards(sampleProducts,"/shop")),
  "/gallery": page("Gallery", `<div class="cards">${hairGallery.map(item=>`<div class="gallery-photo photo">${image(item.image,item.alt)}</div>`).join("")}</div>`),
  "/about": page("About Top Star", '<p>We start with a conversation about what you want, how you care for your hair and what fits your routine.</p><section id="our-team"><h2>Our team</h2><p>Stylist profiles will appear here once published.</p></section>'),
  "/blog": page("The salon journal", "<h2>Preparing for your colour appointment</h2><p>Bring a reference photo and tell your stylist about any previous colour, bleach or chemical treatments.</p>"),
  "/contact": page("Contact &amp; hours", '<section id="salon-details"><h2>Visit the salon</h2><p>Salon contact details and opening hours will appear here when provided.</p></section>'),
  "/book": page("Book an appointment", "<p>This local design preview shows the public website. Live availability requires the booking database.</p>" + button("/services","Browse services","outline")),
  "/cart": page("Your bag", "<p>Your bag is empty.</p>" + button("/shop","Browse haircare","outline")),
};
pages["/account"] = page("My Account",'<section id="appointments"><h2>My Appointments</h2><p>Sign in to view appointments.</p></section><section id="orders"><h2>My Orders</h2><p>Sign in to view orders.</p></section>' + button("/sign-in","Login / Register"));
pages["/sign-in"] = page("Login / Register","<p>Account access requires the configured salon application.</p>");
for (const [slug,entry] of Object.entries(topics)) pages["/topics/"+slug] = page(escape(entry.title),"<p>"+escape(entry.text)+"</p>"+button(entry.link[1],escape(entry.link[0])));
for (const [label,url] of navigation.flatMap(group=>group.items)) {
  if(url.startsWith("/shop?category=")) {
    const category=url.split("=")[1];
    pages[url]=page(escape(label),cards(sampleProducts.filter(item=>item.category===category),"/shop"));
  }
  if(url.startsWith("/book?service=")) {
    pages[url]=page(escape(label),"<p>Selected service: "+escape(sampleServices.find(item=>item.slug===url.split("=")[1])?.name??label)+". Live appointment availability requires the booking database.</p>");
  }
}
for (const item of sampleServices) pages["/services/"+item.slug] = detail(item,"services");
for (const item of sampleProducts) pages["/shop/"+item.slug] = detail(item,"shop");

const styles = `
*{box-sizing:border-box}body{margin:0;background:#fcf8f2;color:#27211d;font:16px/1.65 system-ui,sans-serif}a{color:inherit;text-decoration:none}a:focus-visible,summary:focus-visible{outline:3px solid #8b4d3d;outline-offset:4px}h1,h2,h3,.brand{font:500 1em/1.04 Georgia,serif;margin:0;letter-spacing:-.035em}h1{font-size:clamp(2.5rem,7vw,6rem);overflow-wrap:break-word}h2{font-size:clamp(2rem,4vw,3.4rem)}h3{font-size:1.8rem}.wrap{width:min(100% - clamp(1.5rem,5vw,2.5rem),76rem);margin-inline:auto}.space{padding-block:clamp(3.5rem,7vw,6rem)}header{position:sticky;top:0;z-index:2;background:#fcf8f2;border-bottom:1px solid #27211d20}.bar,.links,.actions,.section-title{display:flex;align-items:center;gap:1rem}.bar{min-height:72px;justify-content:space-between}.links{gap:1.5rem;font-size:.9rem}.brand{font-size:1.65rem}.button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:.5rem 1.35rem;border-radius:99px;background:#334538;color:white;font-size:.875rem;font-weight:650}.button:hover{background:#27211d;color:white}.outline{border:1px solid #334538;background:transparent;color:#334538}.hero-secondary{background:transparent;border:1px solid #fcf8f299}.light{background:#fcf8f2;color:#27211d}.under{text-decoration:underline;text-underline-offset:4px}.hero{display:grid;grid-template-columns:.92fr 1.08fr;min-height:37rem;background:#30231e;color:#fcf8f2}.hero-copy{padding:4rem 2.5rem 4rem max(1.25rem,calc((100vw - 76rem)/2));align-self:center}.hero-copy p{max-width:27rem;font-size:1.15rem;margin:1.5rem 0}.eyebrow{font-size:.74rem;letter-spacing:.18em;text-transform:uppercase;font-weight:700;display:block;margin-bottom:1rem}.photo{position:relative;overflow:hidden;background:linear-gradient(130deg,#605042,#b29279 48%,#d7baaa 75%,#725949)}.photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.hero-photo{min-height:20rem}.section-title{justify-content:space-between;margin-bottom:2rem;align-items:flex-end}.cards,.split{display:grid;gap:1.5rem}.cards{grid-template-columns:repeat(3,minmax(0,1fr))}.split{grid-template-columns:1fr 1fr;align-items:center}.cards article{border:1px solid #27211d19;border-radius:1rem;overflow:hidden;background:#fff}.cards article:hover{box-shadow:0 8px 24px #30241b20}.cards .photo{aspect-ratio:4/3}.portrait-grid figure{margin:0}.portrait-grid .photo{aspect-ratio:4/5;border-radius:1rem}.portrait-grid figcaption{padding:.75rem 0;font-weight:650}.card-body{padding:1.25rem}.card-body p{margin:.5rem 0 0}.green{background:#334538;color:#fcf8f2}.blush{background:#efded8}.products{list-style:none;padding:0;margin:0}.products a{padding:1rem 0;border-bottom:1px solid #ffffff55;display:flex;justify-content:space-between;gap:1rem}.gallery-photo{min-height:20rem;border-radius:1rem}.inner h1{margin:1.25rem 0 2rem}.inner{min-height:55vh}footer{background:#27211d;color:#fcf8f2;padding:3rem 0}footer p{margin:0}details{display:none}@media(max-width:860px){.bar>.links{display:none}details{display:block}details nav{position:absolute;top:100%;left:0;right:0;background:#fcf8f2;padding:.75rem 1.25rem;display:grid;gap:.25rem;max-height:calc(100dvh - 72px);overflow-y:auto}details nav a{padding:.55rem 0;min-height:44px}.bar> .actions> a:not(.button),summary{display:inline-block;padding:.6rem .35rem;min-height:44px}.hero{grid-template-columns:1fr;min-height:0}.hero-copy{padding:clamp(2.5rem,7vw,4rem) clamp(1rem,5vw,3rem)}.hero-photo{aspect-ratio:4/3;min-height:0}.cards{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:520px){.cards,.split{grid-template-columns:1fr}.section-title{align-items:flex-start;flex-direction:column}.hero-copy .actions{display:grid;grid-template-columns:1fr}.bar .actions{gap:.65rem}.bar .button{display:none}}`;

const render = body => `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Top Star Hair and Beauty Salon</title><style>${styles}[id]{scroll-margin-top:6rem}${navigationStyles}</style></head><body><header class="site-header"><div class="wrap bar"><a class="brand" href="/">Top Star</a>${nav}<a href="/cart">Bag</a></div></header><main>${body}</main><footer><div class="wrap"><p class="brand">Top Star Hair and Beauty Salon</p></div></footer></body></html>`;

if(process.argv[2]==="--export"&&process.argv[3]){
  const embedImages = html => html.replace(/src="(\/salon-images\/[a-z-]+\.jpg)"/g,(_,src)=>`src="data:image/jpeg;base64,${readFileSync(new URL("./public"+src, import.meta.url)).toString("base64")}"`);
  const routes = JSON.stringify(Object.fromEntries(Object.entries(pages).map(([path,html])=>[path,embedImages(html)]))).replaceAll("<","\\u003c");
  const router = `<script>
    const pages = ${routes};
    function showPage() {
      const [route, section] = location.hash.slice(1).split("#");
      const path = route.split("?")[0] || "/";
      document.querySelector("main").innerHTML = Object.hasOwn(pages,route) ? pages[route] : Object.hasOwn(pages,path) ? pages[path] : pages["/"];
      document.querySelectorAll('main a[href^="/"]').forEach(link => link.setAttribute("href","#"+link.getAttribute("href")));
      document.querySelectorAll("header details[open]").forEach(menu=>{menu.open=false;});
      const target = section && document.getElementById(section);
      if(target) target.scrollIntoView();
      else window.scrollTo(0,0);
    }
    window.addEventListener("hashchange",showPage);
    showPage();
  </script>`;
  const html = embedImages(render(home)).replaceAll('href="/','href="#/').replace("</body>",router+"</body>");
  writeFileSync(process.argv[3],html);
}else{
  createServer((request,response)=>{
    const url=new URL(request.url,"http://localhost");
    const path=url.pathname;
    if ([photos.hero,...hairGallery.map(item=>item.image)].includes(path)) {
      try {
        const bytes=readFileSync(new URL("./public"+path,import.meta.url));
        response.writeHead(200,{"Content-Type":"image/jpeg"});
        response.end(bytes);
      } catch {
        response.writeHead(404);
        response.end();
      }
      return;
    }
    const route=path+url.search;
    const body=Object.hasOwn(pages,route)?pages[route]:Object.hasOwn(pages,path)?pages[path]:undefined;
    response.writeHead(body?200:404,{"Content-Type":"text/html; charset=utf-8"});
    response.end(render(body??page("Page not found",button("/","Return home"))));
  }).listen(port,"127.0.0.1",()=>console.log("Top Star preview: http://localhost:"+port));
}
