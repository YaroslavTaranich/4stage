import { notFound } from "next/navigation";

import { formatStartingPrice, getProposal, proposalPhotoUrl, signOffer } from "lib/proposals";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import ProposalForm from "./ProposalForm";
import styles from "./proposal.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const proposal = await getProposal((await params).slug);
  return proposal ? { title: proposal.title, description: proposal.description } : {};
}

export default async function ProposalPage({ params }: Props) {
  const proposal = await getProposal((await params).slug);
  if (!proposal) notFound();

  const photos = (proposal.photos ?? []).filter((photo) => photo?.url);

  return (
    <main className={styles.page}>
      <section>
        <h1>{proposal.title}</h1>
        {proposal.cover?.url && (
          <img
            className={styles.cover}
            src={proposalPhotoUrl(proposal.cover.url)}
            alt={proposal.cover.alt ?? ""}
          />
        )}
        <p className={styles.description}>{proposal.description}</p>
        {proposal.priceFromRub != null && (
          <p className={styles.price}>{formatStartingPrice(proposal.priceFromRub)}</p>
        )}
        <h2>Состав комплекта</h2>
        {proposal.publicComposition?.trim() ? (
          <div className={styles.composition}>
            <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
              {proposal.publicComposition}
            </ReactMarkdown>
          </div>
        ) : (
          <ul>
            {proposal.bundle.items.map((item) => (
              <li key={item.roleCode}>
                {item.roleName}{item.quantityMode === "fixed" ? ` × ${item.baseQuantity}` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>
      {photos.length > 0 && (
        <section>
          <h2>Фотографии</h2>
          <div className={styles.photos}>
            {photos.map((photo) => (
              <img
                key={photo.url}
                src={proposalPhotoUrl(photo.url)}
                alt={photo.alt ?? ""}
                loading="lazy"
              />
            ))}
          </div>
        </section>
      )}
      <ProposalForm token={signOffer(proposal)} backline={proposal.reviewRider === true} />
    </main>
  );
}
