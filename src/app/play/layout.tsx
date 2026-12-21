import { StoreHydrator } from "@/store/StoreHydrator";

export default function PlayLayout({ children }: LayoutProps<"/play">) {
  return (
    <>
      <StoreHydrator />
      {children}
    </>
  );
}
