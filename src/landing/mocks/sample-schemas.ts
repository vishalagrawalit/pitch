import type { DesignPrinciple, LandingPageSchema, MotionPrinciple } from "@/src/landing/engine/types";
import { buildCreativeBrief, extractFacts, mapToSchema, type MockScrapedWebsite } from "@/src/landing/mocks/pipeline";

const sampleWebsites: Record<string, MockScrapedWebsite> = {
  barber: {
    website: "https://crownandsteel.example",
    companyName: "Crown & Steel",
    category: "Luxury Barber Studio",
    location: "182 Mercer St, New York, NY",
    phone: "(212) 555-0188",
    summary:
      "Precision cuts, beard detailing, and a members-club experience in a warm, tailored studio.",
    differentiators: [
      "Appointments start on time",
      "Senior barbers lead every visit",
      "Membership perks keep regulars coming back",
    ],
    services: ["Signature Cut", "Beard Sculpt", "Executive Membership"],
    reviews: [
      {
        quote: "Best cut I’ve had in years and the whole room feels intentional.",
        author: "Jordan P.",
        role: "Monthly member",
        rating: 5,
      },
      {
        quote: "They turned a routine appointment into something I actually look forward to.",
        author: "Marcus T.",
        role: "Weekly regular",
        rating: 5,
      },
    ],
    faq: [
      {
        question: "Do I need to book ahead?",
        answer: "Walk-ins are welcome when available, but booking ahead is the easiest way to lock your preferred barber.",
      },
      {
        question: "What’s included in the membership?",
        answer: "Priority scheduling, preferred pricing, and recurring maintenance appointments.",
      },
    ],
    hours: [
      { day: "Mon to Thu", hours: "10am to 8pm" },
      { day: "Fri", hours: "10am to 7pm" },
      { day: "Sat", hours: "9am to 6pm" },
    ],
    gallery: [
      {
        alt: "Warm leather chairs and brass mirrors",
        caption: "Moody materials with polished details",
      },
      {
        alt: "Close crop with clean texture",
        caption: "Precision finishing work",
      },
      {
        alt: "Beard sculpt and towel finish",
        caption: "Signature grooming ritual",
      },
    ],
    rating: 4.9,
    reviewCount: 184,
    preset: "luxuryBarber",
  },
  dentist: {
    website: "https://harborfamilydental.example",
    companyName: "Harbor Family Dental",
    category: "Dental Clinic",
    location: "420 Harbor Ave, Santa Monica, CA",
    phone: "(310) 555-0142",
    summary:
      "Modern preventive, cosmetic, and family dentistry built around calm visits and transparent care plans.",
    differentiators: [
      "Same-week appointments for urgent care",
      "Clear treatment plans with no surprise billing",
      "Comfort-focused staff and digital-first intake",
    ],
    services: ["Preventive Exams", "Invisalign Consults", "Cosmetic Bonding"],
    reviews: [
      {
        quote: "Everything felt easy to understand and nobody rushed me through the options.",
        author: "Ariana L.",
        role: "New patient",
        rating: 5,
      },
    ],
    faq: [
      {
        question: "Do you accept new patients?",
        answer: "Yes. New patient appointments are available most weeks, including after-school hours.",
      },
      {
        question: "Do you offer emergency visits?",
        answer: "Urgent dental care slots open daily and our front desk prioritizes same-day pain cases.",
      },
    ],
    hours: [
      { day: "Mon to Thu", hours: "8am to 5pm" },
      { day: "Fri", hours: "8am to 2pm" },
    ],
    rating: 4.8,
    reviewCount: 236,
    preset: "clinicalDental",
  },
  startup: {
    website: "https://signalforge.example",
    companyName: "SignalForge",
    category: "B2B AI Platform",
    summary:
      "AI enrichment for outbound teams that need prospect signals, messaging angles, and faster campaign turns.",
    differentiators: [
      "Research and creative brief generation in one pipeline",
      "Theme-driven rendering instead of prompt-spun pages",
      "Deterministic outputs that are easier to QA",
    ],
    services: ["Prospect enrichment", "Creative brief generation", "Schema-based page rendering"],
    faq: [
      {
        question: "Do I need to regenerate the page when I change the visual style?",
        answer: "No. Design and motion are resolved at render time through theme tokens.",
      },
    ],
    preset: "startupPitch",
  },
};

export const barberSchema = buildScenarioSchema("barber", "luxury", "smooth");
export const dentistSchema = buildScenarioSchema("dentist", "clinical", "subtle");
export const startupSchema = buildScenarioSchema("startup", "futuristic", "expressive");

export function buildScenarioSchema(
  key: keyof typeof sampleWebsites,
  designPrinciple: DesignPrinciple,
  motionPrinciple: MotionPrinciple,
): LandingPageSchema {
  const facts = extractFacts(sampleWebsites[key]);
  const creativeBrief = buildCreativeBrief(facts);

  return mapToSchema({
    facts,
    creativeBrief,
    designPrinciple,
    motionPrinciple,
    preset: sampleWebsites[key].preset,
  });
}

export function getScenarioContext(
  key: keyof typeof sampleWebsites,
  designPrinciple: DesignPrinciple,
  motionPrinciple: MotionPrinciple,
) {
  const website = sampleWebsites[key];
  const facts = extractFacts(website);
  const creativeBrief = buildCreativeBrief(facts);
  const schema = mapToSchema({
    facts,
    creativeBrief,
    designPrinciple,
    motionPrinciple,
    preset: website.preset,
  });

  return { website, facts, creativeBrief, schema };
}

export const demoScenarioKeys = Object.keys(sampleWebsites) as Array<keyof typeof sampleWebsites>;
