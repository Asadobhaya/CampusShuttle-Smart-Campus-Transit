/**
 * CampusShuttle — Easy On-Spot Presentation / Viva Config (Plain JavaScript)
 * Change brand text, hero headlines, images, feature cards, or form placeholders here
 * without digging into React component logic.
 */

export const SITE_CONFIG = {
  brand: {
    name: 'CampusShuttle',
    subtitle: 'IST Islamabad Transit',
    footerText: 'Institute of Space Technology, Islamabad',
    logoPath: '/images/logo.jpg',
  },

  hero: {
    badge: 'IST Islamabad • Smart Shuttle Network',
    titlePrefix: 'Your Campus Commute,',
    titleHighlight: 'Right on Time.',
    subtitle:
      'Live shuttle tracking, verified seat capacity, and corridor timetables connecting Faizabad, Rawalpindi, Sihala, and IST Campus.',
    primaryButton: 'Get Started',
    secondaryButton: 'Sign In',
    imagePath: '/images/hero-shuttle.jpg',
    imageAlt: 'CampusShuttle commuter coach on Islamabad expressway',
  },

  featuresSection: {
    eyebrow: 'Why CampusShuttle',
    heading: 'Everything You Need for Daily Transit',
    items: [
      {
        key: 'map',
        title: 'Live Corridor Map',
        desc: 'Track active shuttles across Faizabad, Saddar, and Sihala in real time.',
        tone: 'teal',
      },
      {
        key: 'seats',
        title: 'Seat Availability',
        desc: 'Check driver-confirmed Empty, Moderate, or Full status before heading out.',
        tone: 'amber',
      },
      {
        key: 'shifts',
        title: 'Shift Schedules',
        desc: 'Filter morning To IST and afternoon From IST departures in seconds.',
        tone: 'navy',
      },
      {
        key: 'alerts',
        title: 'Delay & Stop Alerts',
        desc: 'Get instant traffic notices and signal your driver with one-tap check-in.',
        tone: 'teal',
      },
    ],
  },

  howItWorks: {
    eyebrow: 'Simple 3-Step Flow',
    heading: 'Board Faster Every Morning',
    imagePath: '/images/campus-stop.jpg',
    imageAlt: 'Students boarding a modern campus shuttle at a sunlit stop',
    imageBadge: 'Verified Driver Check-Ins & Live Occupancy',
    steps: [
      {
        num: '01',
        key: 'pick',
        title: 'Pick Your Corridor',
        desc: 'Select your morning or afternoon route and inspect upcoming stops.',
        tone: 'teal',
      },
      {
        num: '02',
        key: 'checkin',
        title: 'Check Seats & Check In',
        desc: 'Verify seat capacity and let your driver know you are waiting.',
        tone: 'amber',
      },
      {
        num: '03',
        key: 'board',
        title: 'Board On Schedule',
        desc: 'Follow live shuttle movement and receive route alerts as you commute.',
        tone: 'teal',
      },
    ],
  },

  auth: {
    login: {
      badge: 'CampusShuttle Portal',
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
