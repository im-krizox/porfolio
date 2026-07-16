import { Marquee } from "@/components/magicui/marquee";
import techLogos from "@/data/tech-logos.generated.json";

interface TechLogo {
  title: string;
  light: string | null;
  dark: string | null;
}

function TechPill({ item }: { item: TechLogo }) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-2">
      {item.light && (
        <img
          src={item.light}
          alt={item.title}
          className={`h-5 w-5 ${item.dark ? "block dark:hidden" : ""}`}
          loading="lazy"
        />
      )}
      {item.dark && (
        <img
          src={item.dark}
          alt={item.title}
          className="hidden h-5 w-5 dark:block"
          loading="lazy"
        />
      )}
      <span className="text-xs text-[rgb(var(--muted))]">{item.title}</span>
    </div>
  );
}

const logos = (techLogos as TechLogo[]).filter((t) => t.light || t.dark);

export default function TechStripes() {
  return (
    <div className="relative">
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24"
        style={{
          background:
            "linear-gradient(to right, rgb(var(--bg)), transparent)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24"
        style={{
          background:
            "linear-gradient(to left, rgb(var(--bg)), transparent)",
        }}
      />

      <div className="flex flex-col gap-3 overflow-hidden">
        <Marquee className="[--duration:24s]" pauseOnHover>
          {logos.map((item) => (
            <TechPill key={item.title} item={item} />
          ))}
        </Marquee>

        <Marquee className="[--duration:34s]" reverse pauseOnHover>
          {logos.map((item) => (
            <TechPill key={item.title} item={item} />
          ))}
        </Marquee>

        <Marquee className="[--duration:44s]" pauseOnHover>
          {logos.map((item) => (
            <TechPill key={item.title} item={item} />
          ))}
        </Marquee>
      </div>
    </div>
  );
}
