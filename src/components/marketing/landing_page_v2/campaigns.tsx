import Image from "next/image";
import { Ellipsis, Timer } from "lucide-react";

import { cn } from "@/lib/utils";
import { campaignRows, markRepeats, type CampaignPost } from "./content";
import { CardSlider } from "./card-slider";
import { Marquee } from "./marquee";
import { Accent, CONTAINER, ImageSlot, SECTION_GAP, SectionHeader } from "./ui";

const rowSettings = [
  { durationSeconds: 45, offset: 136, reverse: false },
  { durationSeconds: 55, offset: 317, reverse: true },
];

const rows = markRepeats(campaignRows);
const posts = rows.flat().filter((card) => !card.repeat).map((card) => card.item);

function PostCard({ post, repeat }: { post: CampaignPost; repeat: boolean }) {
  return (
    <li aria-hidden={repeat ? true : undefined} className="w-[331px] shrink-0 rounded-2xl border border-grey-200 bg-white px-4 pb-[21px] pt-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-[5px]">
          {post.avatar === "logo" ? (
            <span className="flex size-11 shrink-0 items-center justify-center">
              <Image src="/img/footer/logo-mark.png" alt="" width={63} height={44} className="h-8 w-[calc(2rem*63/44)]" />
            </span>
          ) : (
            <ImageSlot src={post.avatar} sizes="44px" className="size-11 shrink-0 rounded-full" />
          )}
          <div className="flex min-w-0 flex-col gap-1">
            <p className="truncate text-sm leading-4 font-medium text-black-500">{post.author}</p>
            <p className="flex items-center gap-1 text-xs leading-4 font-medium text-grey-500">
              Instagram
              <Timer aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
              3hs
            </p>
          </div>
        </div>
        <Ellipsis aria-hidden="true" className="size-6 shrink-0 text-black-500" />
      </div>

      <div className="relative mt-8 h-[284px] overflow-hidden rounded-2xl bg-primary-50">
        <ImageSlot
          src={post.artwork.src}
          alt={post.alt}
          tone="none"
          sizes={`${Math.ceil(post.artwork.width)}px`}
          className="absolute"
          style={{ left: post.artwork.x, top: post.artwork.y, width: post.artwork.width, height: post.artwork.height }}
        />
      </div>
    </li>
  );
}

export function Campaigns() {
  return (
    <section id="campaigns" className={cn(SECTION_GAP, "scroll-mt-6")}>
      <div className={CONTAINER}>
        <SectionHeader
          pill="See what we have done"
          title={
            <>
              See how we’ve helped <Accent>the people and community</Accent> in real time
            </>
          }
          description="Below are the campaigns and programmes we have done to better the health of the people"
          descriptionClassName="max-w-[596px]"
        />
      </div>

      {/* Phones and tablets get a slider that plays by itself; desktop keeps the moving rows from the design. */}
      <CardSlider label="Campaign posts" autoplayMs={3000} className={cn(CONTAINER, "mt-10 lg:hidden")} trackClassName="gap-6">
        {posts.map((post, postIndex) => (
          <PostCard key={postIndex} post={post} repeat={false} />
        ))}
      </CardSlider>

      {/* Kept inside the page width, with the cards fading in and out at the edges. */}
      <div className={cn(CONTAINER, "mt-[59px] hidden flex-col gap-10 pb-10 lg:flex", "[mask-image:linear-gradient(to_right,transparent,#000_48px,#000_calc(100%_-_48px),transparent)]")}>
        {rows.map((row, index) => (
          <Marquee
            key={index}
            {...rowSettings[index]}
            label={`Campaign posts, row ${index + 1}`}
            repeated={row.every((card) => card.repeat)}
            trackClassName="gap-8 pr-8"
          >
            {row.map((card, cardIndex) => (
              <PostCard key={cardIndex} post={card.item} repeat={card.repeat} />
            ))}
          </Marquee>
        ))}
      </div>
    </section>
  );
}
