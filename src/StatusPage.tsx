import { Link } from "react-router";
import { ArrowRightIcon } from "./icons";
import PageMeta from "./PageMeta";

export default function StatusPage({
  title,
  description,
  linkTo,
  linkLabel,
}: {
  title: string;
  description: string;
  linkTo: string;
  linkLabel: string;
}) {
  return (
    <div className="status-page">
      <PageMeta title={title} description={description} />
      <h1 className="page-title">{title}</h1>
      <p>{description}</p>
      <Link className="text-link" to={linkTo}>
        {linkLabel}
        <ArrowRightIcon />
      </Link>
    </div>
  );
}
