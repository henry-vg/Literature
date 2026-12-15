import { data, type LoaderFunctionArgs } from "react-router";
import { loadCollection } from "./collection.server";
import { paginate } from "./pagination";

export async function loader({ params }: LoaderFunctionArgs) {
  const { bySlug } = await loadCollection();
  const text = bySlug.get(params.slug ?? "");
  const page = Number(/^([1-9]\d*)\.json$/.exec(params.file ?? "")?.[1]);
  const sections = text && paginate(text)[page - 1];
  if (!sections) throw data(null, { status: 404 });
  return Response.json(sections);
}
