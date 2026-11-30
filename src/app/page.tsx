import { redirect } from "next/navigation";

/** Site institucional fica em public/index.html; raiz do Next aponta ao ERP. */
export default function Home() {
  redirect("/auth");
}
