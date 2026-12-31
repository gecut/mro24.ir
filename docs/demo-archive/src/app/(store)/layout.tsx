import { ProductDetailsSheet } from "@/components/features/products/ProductDetailsSheet";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { getProducts } from "@/services/catalog.service";

export default function StoreLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const products = getProducts();

  return (
    <>
      <Navbar products={products} />
      <main className="w-full pt-2 pb-4">{children}</main>
      <Footer />
      <ProductDetailsSheet />
    </>
  );
}
