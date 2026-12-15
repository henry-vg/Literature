import { data, type LoaderFunctionArgs } from "react-router";
import { searchFieldFromSegment } from "../../paths";
import { loadCollection } from "../texts/collection.server";
import { searchIndex } from "./searchIndex.server";

export async function loader({ params }: LoaderFunctionArgs) {
  const field = searchFieldFromSegment(params.field);
  const key = /^([a-z0-9_]{2})\.json$/.exec(params.file ?? "")?.[1];
  const { texts } = await loadCollection();
  const shard = field && key && searchIndex(texts)[field].get(key);
  if (!shard) throw data(null, { status: 404 });
  return Response.json(Object.fromEntries(shard));
}
