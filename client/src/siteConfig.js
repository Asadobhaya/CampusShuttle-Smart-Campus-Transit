/**
 * CampusShuttle — Centralized Copy & Brand Config (Plain JavaScript)
 */

export const SHUTTLE_HOTSPOTS = [
  {
    id: 'tracking',
    label: 'Live GPS & Sim',
    title: 'Dual-Mode Route Telemetry',
    detail:
      'Streams real driver coordinates (LIVE_GPS) or server-side Demo Simulation waypoints with explicit mode badges.',
    localPos: [0, 1.95, 0.2],
  },
  {
    id: 'occupancy',
    label: 'Seat Alert',
    title: 'Driver-Verified Occupancy',
    detail:
      'Displays official EMPTY, MODERATE, and FULL seat status confirmed by the assigned driver.',
    localPos: [1.05, 1.05, -0.3],
  },
  {
    id: 'eta',
    label: 'ETA & Check-In',
    title: 'Stop ETAs & 20-Min Check-In',
    detail:
      'Computes stop-by-stop arrivals and lets students signal waiting demand at their stop.',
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
    subtitle:
      'Live shuttle tracking, honest ETA timelines, driver-confirmed Seat Alerts, and corridor schedules connecting Faizabad, Rawalpindi, Sihala, and IST Campus.',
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
        title: 'Live GPS & Simulation Clarity',
        desc: 'Distinguishes real driver LIVE_GPS, controlled DEMO SIMULATION, and scheduled timetable estimates transparently.',
        tone: 'teal',
      },
      {
        key: 'etas',
        title: 'Stop-by-Stop ETA Estimates',
        desc: 'Computes remaining arrival times from live shuttle progress with explicit freshness timestamps and stale warnings.',
        tone: 'navy',
      },
      {
        key: 'seats',
        title: 'Seat Alert Occupancy',
        desc: 'Official driver-confirmed EMPTY, MODERATE, and FULL status separated cleanly from student crowd reports.',
        tone: 'teal',
      },
      {
        key: 'shifts',
        title: 'Schedules & Transport Alerts',
        desc: 'Morning To IST and Afternoon From IST timetables paired with route-scoped delay notices and 20-min stop check-ins.',
        tone: 'navy',
      },
    ],
  },

  showcase: {
    eyebrow: 'Interactive Map & Telemetry',
    heading: 'Live Corridor Preview',
    subtitle:
      'Inspect configured Islamabad corridors, verified OpenStreetMap stop provenance, ETA timelines, and shuttle occupancy directly from MongoDB.',
  },

  cta: {
    eyebrow: 'Ready to Ride',
    heading: 'Start Your Smarter IST Commute Today.',
    subtitle:
      'Sign up as an IST student to view live routes and check in at your stop, or sign in to access Driver and Transport Admin consoles.',
  },

  auth: {
    login: {
      badge: 'CampusShuttle Portal',
      asideImagePath: '/images/campus-stop.jpg',
      asideTitle: 'Welcome Back',
      asideSubtitle: 'Track live shuttles, seat status, and daily IST schedules in one place.',
      heading: 'Sign In',
      subtitle: 'Access your Student, Driver, or Admin dashboard.',
      emailPlaceholder: 'name@ist.edu.pk',
    },
    register: {
      badge: 'IST Student Signup',
      asideTitle: 'Join CampusShuttle',
      asideSubtitle: 'Create your student account for live route tracking, stop check-ins, and seat updates.',
      heading: 'Create Student Account',
      subtitle: 'Sign up with your IST student email to get started.',
      namePlaceholder: 'e.g. Malik Asad Obhaya',
      emailPlaceholder: 'malikasad.student@ist.edu.pk',
      regNoPlaceholder: '240201027',
    },
  },
};
