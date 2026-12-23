import { data, type LoaderFunctionArgs } from "react-router";
import { loadCollection } from "../texts/collection.server";
import { textOpening } from "./opening";

export async function loader({ params }: LoaderFunctionArgs) {
  const { bySlug } = await loadCollection();
  const slug = /^(.+)\.json$/.exec(params.file ?? "")?.[1];
  const text = slug === undefined ? undefined : bySlug.get(slug);
  if (!text) throw data(null, { status: 404 });
  return Response.json(textOpening(text));
}
