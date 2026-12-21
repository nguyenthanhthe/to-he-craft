import { StoreHydrator } from "@/store/StoreHydrator";

export default function StudyLayout({ children }: LayoutProps<"/study">) {
  return (
    <>
      <StoreHydrator />
      {children}
    </>
  );
}
