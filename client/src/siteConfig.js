/**
 * CampusShuttle — Centralized Copy & Brand Config (Plain JavaScript)
 */

export const SHUTTLE_HOTSPOTS = [
  {
    id: 'tracking',
    label: 'Live GPS & Sim',
    title: 'Dual-Mode Route Telemetry',
    detail: 'Live driver GPS or Demo Simulation with clear badges.',
    localPos: [0, 1.95, 0.2],
  },
  {
    id: 'occupancy',
    label: 'Seat Alert',
    title: 'Driver-Verified Occupancy',
    detail: 'Official EMPTY, MODERATE, and FULL status from driver.',
    localPos: [1.05, 1.05, -0.3],
  },
  {
    id: 'eta',
    label: 'ETA & Check-In',
    title: 'Stop ETAs & 20-Min Check-In',
    detail: 'Live stop ETAs and 20-min waiting check-ins.',
    localPos: [0, 0.85, 2.35],
  },
];

export const SITE_CONFIG = {
  brand: {
    name: 'CampusShuttle',
    subtitle: 'IST Islamabad Transit',
    footerText: 'Institute of Space Technology, Islamabad',
    logoPath: '/images/logo.jpg',
  },

  hero: {
    badge: 'Institute of Space Technology • Islamabad',
    titlePrefix: 'Your Campus Commute,',
    titleHighlight: 'Without the Guesswork.',
    subtitle: 'Live tracking, ETAs, Seat Alerts, and schedules for IST Islamabad.',
    primaryButton: 'Explore Routes',
    secondaryButton: 'Get Started',
    imagePath: '/images/hero-shuttle.jpg',
    imageAlt: 'CampusShuttle commuter coach along Islamabad Expressway',
  },

  featuresSection: {
    eyebrow: 'Platform Capabilities',
    heading: 'Built for Precision Campus Mobility',
    items: [
      {
        key: 'map',
        title: 'Live GPS & Simulation',
        desc: 'Clear LIVE_GPS, DEMO SIM, and scheduled modes.',
        tone: 'teal',
      },
      {
        key: 'etas',
        title: 'Stop-by-Stop ETAs',
        desc: 'Live arrival estimates with freshness badges.',
        tone: 'navy',
      },
      {
        key: 'seats',
        title: 'Seat Alert Occupancy',
        desc: 'Driver-verified EMPTY, MODERATE, and FULL status.',
        tone: 'teal',
      },
      {
        key: 'shifts',
        title: 'Schedules & Alerts',
        desc: 'Daily timetables, alerts, and 20-min check-ins.',
        tone: 'navy',
      },
    ],
  },

  showcase: {
    eyebrow: 'Interactive Map & Telemetry',
    heading: 'Live Corridor Preview',
    subtitle: 'Live routes, stop ETAs, and seat occupancy from MongoDB.',
  },

  cta: {
    eyebrow: 'Ready to Ride',
    heading: 'Ready to Ride?',
    subtitle: 'Sign up as a student or sign in to your dashboard.',
  },

  auth: {
    login: {
      badge: 'CampusShuttle Portal',
      asideImagePath: '/images/campus-stop.jpg',
      asideTitle: 'Welcome Back',
      asideSubtitle: 'Live shuttles, seats, and IST schedules.',
      heading: 'Sign In',
      subtitle: 'Student, Driver, or Admin access.',
      emailPlaceholder: 'name@ist.edu.pk',
    },
    register: {
      badge: 'IST Student Signup',
      asideTitle: 'Join CampusShuttle',
      asideSubtitle: 'Live routes, seat booking, and alerts.',
      heading: 'Student Sign Up',
      subtitle: 'Register with your IST email.',
      namePlaceholder: 'e.g. Malik Asad Obhaya',
      emailPlaceholder: 'malikasad.student@ist.edu.pk',
      regNoPlaceholder: '240201027',
    },
  },
};
