export type ImageSrc = string | null;

// Image slots render as blank blocks until a path under /public is set here.
const blank = null as ImageSrc;

export const images = {
  hero: {
    avatars: [
      "/img/landing-v2/hero/avatar-1.webp",
      "/img/landing-v2/hero/avatar-2.webp",
      "/img/landing-v2/hero/avatar-3.webp",
      "/img/landing-v2/hero/avatar-4.webp",
    ],
    nurseSlide: "/img/landing-v2/hero/slide-nurse.webp",
    doctorSlide: "/img/landing-v2/hero/slide-doctor-phone.webp",
  },
  introBanner: {
    avatars: [
      "/img/landing-v2/intro-banner/avatar-nurse.webp",
      "/img/landing-v2/intro-banner/avatar-man-with-cap.webp",
      "/img/landing-v2/intro-banner/avatar-woman-on-phone.webp",
      "/img/landing-v2/intro-banner/avatar-smiling-woman.webp",
    ],
  },
  whyChoose: {
    pattern: blank,
    photo: blank,
    doctor: blank,
  },
  howWeCanHelp: {
    pattern: blank,
    photo: blank,
  },
  campaigns: {
    davidJohnson: blank,
    campaignDesign02: blank,
    founders50: blank,
    campaignDesign06: blank,
    worldMenopauseDay: blank,
    worldPolioDay: blank,
  },
  testimonials: {
    crystalMaiden: blank,
    amaraJohnson: blank,
    sarahBenson: blank,
    jamesWilliams: blank,
    gregUdo: blank,
    sarahBensonAlt: blank,
  },
  appCta: {
    photo: blank,
  },
};

const nurseSlide = {
  src: images.hero.nurseSlide,
  alt: "A nurse in blue scrubs and a face mask attends to a patient",
};
const doctorSlide = {
  src: images.hero.doctorSlide,
  alt: "A doctor in a white coat using a smartphone",
};

// Six slides so the row can loop without a visible jump; the first one starts in the centre.
export const heroSlides = [nurseSlide, doctorSlide, nurseSlide, doctorSlide, nurseSlide, doctorSlide];

export const appLinks: { appStore: string | null; googlePlay: string | null } = {
  appStore: null,
  googlePlay: null,
};

export const navLinks = [
  { label: "Home", href: "#home" },
  { label: "Why Caretekk", href: "#why-caretekk" },
  { label: "Services", href: "#services" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "FAQ", href: "#faq" },
];

export const steps = [
  {
    title: "Create your account",
    description: "Start by downloading and signing into the app",
    descriptionClassName: "max-w-[310px]",
    tone: "green",
  },
  {
    title: "Verify your Identity",
    description: "Upload any of your ID to be able to identify your identity",
    descriptionClassName: "max-w-[366px]",
    tone: "yellow",
  },
  {
    title: "Choose your path",
    description: "You can then proceed to book or schedule for your appointment",
    descriptionClassName: "max-w-[366px]",
    tone: "blue",
  },
] as const;

export type CampaignPost = {
  author: string;
  avatar: ImageSrc | "logo";
  image: ImageSrc;
  alt: string;
};

const davidPost = (image: ImageSrc, alt: string): CampaignPost => ({
  author: "David Johnson",
  avatar: images.campaigns.davidJohnson,
  image,
  alt,
});

const caretekkPost = (image: ImageSrc, alt: string): CampaignPost => ({
  author: "Caretekk Health Technologies",
  avatar: "logo",
  image,
  alt,
});

const participatePost = davidPost(images.campaigns.campaignDesign02, "Founder 50 campaign post: who can participate?");
const founderPost = davidPost(images.campaigns.founders50, "Campaign post: is Founder 50 consultation for you?");
const coveragePost = caretekkPost(images.campaigns.campaignDesign06, "Campaign post: does Founder 50 cover all Caretekk services?");
const menopausePost = caretekkPost(images.campaigns.worldMenopauseDay, "World Menopause Day campaign post");
const polioPost = caretekkPost(images.campaigns.worldPolioDay, "World Polio Day campaign post");

export const campaignRows: CampaignPost[][] = [
  [participatePost, founderPost, coveragePost, menopausePost, polioPost],
  [participatePost, coveragePost, founderPost, coveragePost, polioPost, coveragePost],
];

export type Testimonial = {
  name: string;
  detail: string;
  avatar: ImageSrc;
  quote: string;
};

const nursingQuote =
  "Having access to nursing and caregiving services through one platform gives our family more confidence in arranging her care";
const platformQuote =
  "Platforms like Caretekk have the potential to make finding and booking professional healthcare support easier";

const crystalMaiden: Testimonial = {
  name: "Crystal Maiden",
  detail: "UIUX Designer",
  avatar: images.testimonials.crystalMaiden,
  quote: nursingQuote,
};

const amaraJohnson: Testimonial = {
  name: "Amara Johnson",
  detail: "Eket, Akwa Ibom",
  avatar: images.testimonials.amaraJohnson,
  quote:
    "Booking a doctor's consultation was so much easier than I expected. I could find the care I needed without the stress of going around looking for a hospital. Caretekk made the whole process feel simple",
};

const sarahBenson: Testimonial = {
  name: "Sarah Benson",
  detail: "Ikot Ekpene, Akwa Ibom",
  avatar: images.testimonials.sarahBenson,
  quote:
    "I I love how convenient it is to find healthcare professionals. Having my appointments organised in one place makes it easier to keep track of my healthcare.",
};

const jamesWilliams: Testimonial = {
  name: "James Williams",
  detail: "Eket, Akwa Ibom",
  avatar: images.testimonials.jamesWilliams,
  quote: nursingQuote,
};

const gregUdo: Testimonial = {
  name: "Greg Udo",
  detail: "Uyo, Akwa Ibom",
  avatar: images.testimonials.gregUdo,
  quote: platformQuote,
};

const sarahBensonAlt: Testimonial = {
  name: "Sarah Benson",
  detail: "Ikot Ekpene, Akwa Ibom",
  avatar: images.testimonials.sarahBensonAlt,
  quote: platformQuote,
};

export const testimonialRows: Testimonial[][] = [
  [crystalMaiden, amaraJohnson, sarahBenson],
  [jamesWilliams, gregUdo, jamesWilliams, sarahBensonAlt],
  [crystalMaiden, amaraJohnson, sarahBenson],
];

export const faqItems: Array<{ question: string; answer: string | null }> = Array.from({ length: 7 }, () => ({
  question: "Is my informations save when i share it with a Doctor?",
  answer: null,
}));

export const footerColumns = [
  {
    title: "Company",
    links: [
      { label: "Why choose us", href: "#why-caretekk" },
      { label: "How to get started", href: "#how-it-works" },
      { label: "What we have done", href: "#campaigns" },
      { label: "Testimony", href: "#testimonials" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms", href: "#" },
      { label: "Privacy", href: "/privacy/advertising" },
    ],
  },
];

export const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61590257786343" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/caretekk-health-technologies-ltd/" },
  { label: "Instagram", href: "https://www.instagram.com/caretekk_health/" },
] as const;
