import { test,expect } from "@playwright/test";
test.beforeEach(async({page})=>{
 await page.addInitScript(()=>localStorage.setItem("top-star-consent-v1","essential"));
});
test("navigate from the home page to a service and booking",async({page})=>{
 await page.goto("/");
 await expect(page.getByRole("heading",{level:1})).toBeVisible();
 await page.getByRole("link",{name:"Explore services"}).click();
 await page.getByRole("link",{name:"Cut & Finish"}).click();
 await page.getByRole("link",{name:"Book this service"}).click();
 await expect(page).toHaveURL(/\/book\?service=cut-and-finish/);
});
test("shop product, empty bag and configured Checkout",async({page})=>{
 await page.goto("/shop");
 await page.getByRole("link",{name:/Silk Finish Hair Oil/}).click();
 if(!process.env.E2E_STRIPE_TEST){
  await page.getByRole("link",{name:"Bag",exact:true}).click();
  await expect(page.getByText("Your bag is empty.")).toBeVisible();
  return;
 }
 await page.getByRole("button",{name:"Add to bag"}).click();
 await page.getByRole("link",{name:"View bag"}).click();
 await page.getByLabel("Name",{exact:true}).fill("Test Checkout");
 await page.getByLabel("Email",{exact:true}).fill("checkout@example.invalid");
 await page.getByRole("button",{name:"Continue to secure payment"}).click();
 await expect(page).toHaveURL(/^https:\/\/checkout\.stripe\.com\//,{timeout:20000});
});
test("book a seeded service with the test database",async({page})=>{
 test.skip(!process.env.E2E_BOOKING,"Requires seeded PostgreSQL and deposits disabled");
 await page.goto("/book?service=cut-and-finish");
 const date=new Date(Date.now()+5*86400000);
 while(date.getUTCDay()===0||date.getUTCDay()===1)date.setUTCDate(date.getUTCDate()+1);
 await page.getByLabel("Date",{exact:true}).fill(date.toISOString().slice(0,10));
 await page.getByRole("button",{name:"Find available times"}).click();
 await page.getByRole("radio").first().check();
 await page.getByLabel("Name",{exact:true}).fill("Test Booking");
 await page.getByLabel("Email",{exact:true}).fill("booking@example.invalid");
 await page.getByLabel("Phone",{exact:true}).fill("07000000000");
 await page.getByRole("button",{name:"Continue booking"}).click();
 await expect(page.getByRole("heading",{level:1,name:"Appointment confirmed"})).toBeVisible();
});
