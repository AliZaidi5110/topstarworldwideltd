"use client";

import { useState } from "react";
import { Button } from "./ui/button";

type Variant = { sku: string; name: string; price: number; stock: number; lowStock: number; active: boolean };
type VariantForm = Omit<Variant, "price"> & { price: string };
type Product = { slug: string; name: string; description: string; category: string; images: string[]; active: boolean; variants: VariantForm[] };
type Category = { id: string; name: string; count: number };
const newVariant: VariantForm = { sku: "", name: "Standard", price: "", stock: 0, lowStock: 5, active: true };

async function request(path: string, body: FormData | Record<string, unknown>) {
  const response = await fetch("/api/admin/" + path, {
    method: "POST",
    ...(body instanceof FormData ? { body } : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Unable to save changes.");
  return result;
}

function CategoryForm({ category }: { category?: Category }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  return <form className="flex flex-wrap items-end gap-3" onSubmit={async event => {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get("name");
    setPending(true);
    setMessage("");
    try {
      await request("products", { action: "category", recordId: category?.id, data: { name } });
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save category.");
      setPending(false);
    }
  }}>
    <label>{category ? category.count + " products · Category name" : "New category name"}
      <input name="name" required maxLength={200} defaultValue={category?.name} />
    </label>
    <Button disabled={pending}>{category ? "Rename" : "Create category"}</Button>
    {message && <p role="alert">{message}</p>}
  </form>;
}

export function ProductCategories({ categories }: { categories: Category[] }) {
  return <details className="rounded-card border border-black/15 bg-white p-4">
    <summary className="cursor-pointer font-semibold">Manage product categories</summary>
    <div className="mt-3 stack"><CategoryForm />{categories.map(category => <CategoryForm key={category.id} category={category} />)}</div>
  </details>;
}

export function ProductEditor({ categories, recordId, initial }: { categories: Category[]; recordId?: string; initial?: Record<string, unknown> }) {
  const existing = initial as (Omit<Product, "variants"> & { variants: Variant[] }) | undefined;
  const [product, setProduct] = useState<Product>(() => existing ? {
    ...existing, variants: existing.variants.map(item => ({ ...item, price: (item.price / 100).toFixed(2) })),
  } : {
    slug: "", name: "", description: "", category: "", images: [], active: false, variants: [{ ...newVariant }],
  });
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newCategory, setNewCategory] = useState(!categories.length);
  function update(fields: Partial<Product>) {
    setProduct(current => ({ ...current, ...fields }));
  }
  function updateVariant(index: number, fields: Partial<VariantForm>) {
    setProduct(current => ({ ...current, variants: current.variants.map((item, i) => i === index ? { ...item, ...fields } : item) }));
  }
  async function uploadPictures(files: File[]) {
    if (!files.length) return;
    if (files.length > 8 - product.images.length) {
      setMessage("Choose up to " + (8 - product.images.length) + " more photos.");
      return;
    }
    if (files.some(file => file.size > 4_000_000)) {
      setMessage("Each photo must be 4 MB or smaller.");
      return;
    }
    setUploading(true);
    setMessage("");
    const failed: string[] = [];
    try {
      for (const file of files) {
        const form = new FormData();
        form.set("image", file);
        try {
          const { url } = await request("product-images", form);
          if (typeof url !== "string") throw new Error("No image was returned.");
          setProduct(current => ({ ...current, images: [...current.images, url] }));
        } catch (error) {
          failed.push(file.name + " (" + (error instanceof Error ? error.message : "Upload failed") + ")");
        }
      }
      if (failed.length) setMessage("Could not upload: " + failed.join(", "));
    } finally {
      setUploading(false);
    }
  }

  return <details className="rounded-card border border-black/15 bg-white p-4">
    <summary className="cursor-pointer font-semibold">{recordId ? "Edit product" : "Add product"}</summary>
    <form className="mt-3 stack" onSubmit={async event => {
      event.preventDefault();
      setPending(true);
      setMessage("");
      const slug = product.slug || product.name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").slice(0, 100).replace(/^-|-$/g, "");
      try {
        await request("products", { action: "save", recordId, data: { ...product, slug, categoryId: categories.find(item => item.name.toLowerCase() === product.category.trim().toLowerCase())?.id, variants: product.variants.map(item => ({ ...item, price: Math.round(Number(item.price) * 100) })) } });
        window.location.reload();
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Unable to save product.");
        setPending(false);
      }
    }}>
      <label>Product name<input required maxLength={200} value={product.name} onChange={event => update({ name: event.target.value })} /></label>
      {recordId && <label>Product URL slug<input maxLength={100} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={product.slug} onChange={event => update({ slug: event.target.value })} /></label>}
      {newCategory
        ? <label>New category name<input required maxLength={200} value={product.category} onChange={event => update({ category: event.target.value })} /></label>
        : <label>Category<select required value={product.category} onChange={event => update({ category: event.target.value })}>
          <option value="">Select a category</option>
          {categories.map(category => <option key={category.id}>{category.name}</option>)}
        </select></label>}
      {categories.length > 0 && <button type="button" className="under justify-self-start" onClick={() => {
        setNewCategory(!newCategory);
        update({ category: "" });
      }}>{newCategory ? "Choose an existing category" : "Create a new category"}</button>}
      <label>Description<textarea required minLength={8} maxLength={2500} value={product.description} onChange={event => update({ description: event.target.value })} /></label>
      <fieldset className="stack">
        <legend className="font-semibold">Product pictures</legend>
        <p>Select up to eight JPEG, PNG or WebP photos, up to 4 MB each. The cover photo appears in the shop listing.</p>
        {product.images.length > 0 && <ul className="grid gap-3 sm:grid-cols-2">
          {product.images.map((url, index) => <li key={url + index} className="flex items-center gap-3 rounded border border-black/15 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={"Product photo " + (index + 1)} className="size-16 rounded object-cover" />
            <div className="grid justify-items-start gap-1 text-sm">
              {index === 0 ? <span className="font-semibold">Cover photo</span> : <button type="button" className="under" disabled={uploading || pending} onClick={() => update({ images: [url, ...product.images.filter((_, i) => i !== index)] })}>Make photo {index + 1} the cover</button>}
              <button type="button" className="under" disabled={uploading || pending} onClick={() => update({ images: product.images.filter((_, i) => i !== index) })}>Remove photo {index + 1}</button>
            </div>
          </li>)}
        </ul>}
        <label>Upload product photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading || pending || product.images.length >= 8} onChange={event => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          void uploadPictures(files);
        }} /></label>
        {uploading && <p role="status">Uploading photos…</p>}
      </fieldset>
      <fieldset className="stack">
        <legend className="font-semibold">Prices and inventory</legend>
        {product.variants.map((variant, index) => <fieldset key={index} className="grid gap-3 rounded border border-black/15 p-3 sm:grid-cols-2">
          <legend>Variant {index + 1}</legend>
          <label>Variant name<input required maxLength={200} value={variant.name} onChange={event => updateVariant(index, { name: event.target.value })} /></label>
          <label>SKU<input required readOnly={Boolean(existing?.variants.some(item => item.sku === variant.sku))} maxLength={200} value={variant.sku} onChange={event => updateVariant(index, { sku: event.target.value })} /></label>
          <label>Price (£)<input type="number" required min="0.01" max="10000" step="0.01" value={variant.price} onChange={event => updateVariant(index, { price: event.target.value })} /></label>
          <label>Stock quantity<input type="number" required min="0" max="100000" value={variant.stock} onChange={event => updateVariant(index, { stock: Number(event.target.value) })} /></label>
          <label>Low-stock threshold<input type="number" required min="0" max="100000" value={variant.lowStock} onChange={event => updateVariant(index, { lowStock: Number(event.target.value) })} /></label>
          <label>Available for sale<input type="checkbox" checked={variant.active} onChange={event => updateVariant(index, { active: event.target.checked })} /></label>
          {index > 0 && index >= (existing?.variants.length ?? 0) && <button type="button" className="under" onClick={() => update({ variants: product.variants.filter((_, i) => i !== index) })}>Remove variant</button>}
        </fieldset>)}
        <button type="button" className="under" disabled={product.variants.length >= 20} onClick={() => update({ variants: [...product.variants, { ...newVariant }] })}>Add variant</button>
      </fieldset>
      <label>Publish in shop<input type="checkbox" checked={product.active} onChange={event => update({ active: event.target.checked })} /></label>
      {message && <p role="alert">{message}</p>}
      <Button disabled={pending || uploading || !product.images.length}>{pending ? "Saving…" : product.active ? "Save and publish" : "Save as hidden"}</Button>
    </form>
  </details>;
}
