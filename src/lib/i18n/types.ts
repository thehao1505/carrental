/**
 * Shape shared by every dictionary. `en.ts` is declared `satisfies Dictionary`,
 * so a missing translation is a compile error rather than a string that silently
 * falls back to Vietnamese in production.
 *
 * Every value must be plain JSON-serializable data. Dictionaries are handed from
 * Server Components to Client Components as props, and React cannot serialize a
 * function across that boundary — so strings that need a runtime value use a
 * `{placeholder}` token and `interpolate()` from ./interpolate instead.
 */

export type NavLink = {
  label: string;
  href: string;
};

export type Dictionary = {
  /** hreflang / <html lang> value. */
  htmlLang: string;

  /** Site-wide SEO defaults applied by the root layout. */
  site: {
    titleDefault: string;
    /** Next.js title template, must contain "%s". */
    titleTemplate: string;
    description: string;
    keywords: string[];
    ogTitle: string;
    ogImageAlt: string;
    twitterTitle: string;
  };

  header: {
    nav: NavLink[];
    logoAlt: string;
    openMenu: string;
    closeMenu: string;
  };

  contactButton: {
    label: string;
  };

  subHeader: {
    address: string;
  };

  floating: {
    /** Uses the `{phone}` placeholder. */
    callAria: string;
    zaloLabel: string;
    /** Uses the `{phone}` placeholder. */
    zaloAria: string;
    backToTopAria: string;
    /** Desktop pill beside the call button that copies the number. Uses `{phone}`. */
    copyAria: string;
    copyHint: string;
    copied: string;
  };

  map: {
    title: string;
  };

  languageSwitcher: {
    /** aria-label on the switcher control. */
    label: string;
    /** Short code shown in the UI, e.g. "EN". */
    options: { locale: string; short: string; name: string }[];
  };

  /**
   * Banner offering this locale to a visitor whose browser prefers it while
   * they read another one. Rendered in the language it offers, so the copy is
   * taken from the *target* locale's dictionary, not the page's.
   */
  localeSuggestion: {
    message: string;
    switchCta: string;
    /** aria-label of the close button. */
    dismiss: string;
  };

  footer: {
    logoAlt: string;
    tagline: string;
    newsletterHeading: string;
    inputPlaceholder: string;
    /** Shown when the input is neither a valid email nor a phone number. */
    invalidInput: string;
    submit: string;
    submitting: string;
    success: string;
    error: string;
    columns: { title: string; links: NavLink[] }[];
    contact: {
      title: string;
      facebook: string;
      zaloLabel: string;
      addressLines: string[];
    };
  };

  newsSection: {
    heading: string;
    noImage: string;
    readMore: string;
  };

  testimonials: {
    heading: string;
    closing: string;
  };

  pagination: {
    ariaLabel: string;
    prev: string;
    next: string;
  };

  notFound: {
    title: string;
    heading: string;
    body: string;
    homeCta: string;
    contactCta: string;
  };

  /**
   * Tour enquiry form on the tours page.
   *
   * `tourOptions` / `groupOptions` keep their `value` in Vietnamese on purpose:
   * that value is what gets posted to the inbox, and the person reading the
   * enquiries works in Vietnamese. Only `label`, what the visitor reads, is
   * translated — so both language feeds stay comparable.
   */
  /**
   * The /bang-gia price tables.
   *
   * The prices themselves are numbers shared by every locale, in
   * src/features/bang-gia/price-tables.ts. `rows` here holds only the leading
   * label cells of each row (route, duration, distance); the price cells are
   * appended at render time.
   */
  pricing: {
    hero: { imageAlt: string; h1: string };
    /**
     * Answer-first price summary above the tables. `{name}` tokens are filled
     * from price-tables.ts by BangGiaCard, so the numbers have one source.
     */
    summary: { label: string; body: string };
    intro: {
      h2: string;
      lead: string;
      factors: string[];
      example: string;
      advice: string;
    };
    tables: {
      h2: string;
      headers: string[];
      /** Label cells only; prices come from price-tables.ts. */
      rows: string[][];
      note: string;
    }[];
    /**
     * How a VND amount is written. `{amount}` is the number with digit grouping
     * from `Intl.NumberFormat` (1.400.000 / 1,400,000); the symbol and its
     * placement are per-locale copy.
     */
    priceFormat: { amount: string; perKm: string; from: string };
    /** Button under the 29/45-seat table. */
    quoteCta: string;
    drivers: { h2: string; paragraphs: string[] };
    fleet: { h2: string; body: string; imageAlt: string };
    cta: { h2: string; body: string; button: string };
  };
  tourBooking: {
    nameLabel: string;
    namePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    tourLabel: string;
    tourPlaceholder: string;
    tourOptions: { value: string; label: string }[];
    groupLabel: string;
    groupPlaceholder: string;
    groupOptions: { value: string; label: string }[];
    dateLabel: string;
    noteLabel: string;
    notePlaceholder: string;
    submit: string;
    submitting: string;
    success: string;
    error: string;
    errorNetwork: string;
    /** The hotline line is split because the number itself is a link. */
    hotlineBefore: string;
    hotlineNumber: string;
    hotlineAfter: string;
  };

  pages: {
    home: {
      hero: {
        tagline: string;
        h1: string;
        intro: string;
        pricingPrompt: string;
        priceLine: string;
        /** Short proof line under the price: local drivers, since 2018, hours. */
        facts: string;
        callCta: string;
        zaloCta: string;
        /** Accessible name of the seat-count switcher. */
        seatRailLabel: string;
        /** Uses the `{vehicle}` placeholder. */
        viewVehicle: string;
        /** Uses the `{vehicle}` placeholder. */
        interiorAlt: string;
      };
      fleet: {
        heading: string;
        lead: string;
      };
      /** The six vehicle sizes: the hero's seat rail and the fleet line-up. */
      vehicles: {
        value: string;
        slug: string;
        title: string;
        description: string;
        /** Two- or three-word use case for the hero's seat rail. */
        useCase: string;
        /** Exterior cut-out on white, trimmed to the vehicle. */
        image: string;
        /** Cabin photo shown full-bleed in the hero. */
        interior: string;
      }[];
    };

    carRentalListing: {
      hero: {
        imageAlt: string;
        h1: string;
        subtitle: string;
        callCta: string;
        zaloCta: string;
      };
      /**
       * `*Html` fields hold authored rich text with inline <strong> emphasis.
       * They are repo-authored content, never user input, and are rendered with
       * dangerouslySetInnerHTML the same way src/lib/data/car-rental.ts is.
       */
      intro: { h2: string; bodyHtml: string };
      priceTable: {
        h2: string;
        lead: string;
        headers: {
          type: string;
          seats: string;
          priceFrom: string;
          bestFor: string;
        };
        rows: {
          type: string;
          seats: string;
          price: string;
          bestFor: string;
        }[];
      };
      whyUs: {
        h2: string;
        lead: string;
        items: { title: string; body: string }[];
      };
      process: {
        h2: string;
        lead: string;
        steps: { title: string; body: string }[];
      };
      cards: {
        /** Uses the `{price}` placeholder. */
        priceFrom: string;
        readMore: string;
        /** Keyed by vehicle slug for the current locale. */
        excerpts: Record<string, string>;
        startingPrices: Record<string, string>;
      };
      destinations: {
        h2: string;
        lead: string;
        items: { name: string; body: string }[];
        outro: string;
      };
      featured: { title: string; subtitle: string };
      cta: { h2: string; body: string; button: string };
    };

    contact: {
      h1: string;
      lead: string;
      labels: {
        phone: string;
        zalo: string;
        email: string;
        address: string;
        facebook: string;
      };
      facebookLinkText: string;
      form: {
        heading: string;
        nameLabel: string;
        phoneLabel: string;
        contentLabel: string;
        submit: string;
        submitting: string;
        success: string;
        error: string;
      };
      mapHeading: string;
      responseNote: string;
    };

    about: {
      hero: { imageAlt: string; h1: string };
      origin: {
        h2: string;
        paragraph1Html: string;
        paragraph2Html: string;
        imageAlt: string;
      };
      values: {
        h2: string;
        /** `icon` selects a lucide component in the component's icon map. */
        items: {
          icon: "users" | "settings" | "badgeCheck" | "car";
          title: string;
          description: string;
        }[];
      };
      whyRent: { h2: string; items: string[] };
      services: { h2: string; items: string[]; imageAlt: string };
      commitments: {
        h2: string;
        blocks: {
          h3: string;
          /** Rendered as rich text; may contain <br />. */
          leadHtml: string;
          bullets?: string[];
        }[];
        imageAlt: string;
      };
      cta: { h2: string; body: string; button: string };
    };
  };

  /**
   * The /dat-xe booking wizard. Amounts use `{amount}`; other runtime values
   * use the placeholder named in each comment.
   */
  booking: {
    h1: string;
    lead: string;
    /** Under the H1: "Prefer to talk? Call or message on Zalo". */
    talkPrompt: string;
    callCta: string;
    zaloCta: string;
    /** Short labels for the call / Zalo buttons in the wizard's bottom bar. */
    callShort: string;
    zaloShort: string;
    steps: { trip: string; route: string; vehicle: string; contact: string };
    /** "Step {n} of {total}". */
    stepOf: string;
    back: string;
    next: string;
    trip: {
      heading: string;
      typeLabel: string;
      oneWay: string;
      oneWayHint: string;
      roundTrip: string;
      roundTripHint: string;
      startDate: string;
      startTime: string;
      endDate: string;
      passengers: string;
      paxLess: string;
      paxMore: string;
      errorStartDate: string;
      errorEndDate: string;
    };
    route: {
      heading: string;
      lead: string;
      mapLabel: string;
      searchLabel: string;
      searchPlaceholder: string;
      search: string;
      searching: string;
      noResults: string;
      searchError: string;
      quickPicks: string;
      quickGroups: { pickup: string; sight: string; province: string };
      /** Timed itinerary. */
      plan: {
        /** "Day {n}". */
        day: string;
        pickupAt: string;
        arriveAt: string;
        /** "leaves {time}". */
        departAt: string;
        /** "Back at pick-up around {time}". */
        backAt: string;
        /** "{km} km · about {time} driving". */
        leg: string;
        /** Duration pieces: "{h} h", "{m} min". */
        hours: string;
        minutes: string;
        stayLabel: string;
        /** Labels keyed by minutes as a string. */
        stayOptions: Record<string, string>;
        arriveLabel: string;
        arriveHint: string;
        noteLabel: string;
        notePlaceholder: string;
        edit: string;
        done: string;
        ownTime: string;
        timesNote: string;
        /** Board column: "Day {n}" plus the date. */
        startLabel: string;
        emptyDay: string;
        /** "From last night's stop: {km} km · about {time}". */
        fromOvernight: string;
        overnightAt: string;
        endsHere: string;
        moveToDay: string;
        addToDay: string;
        /** aria-label of a drag handle: "Drag {name}". */
        dragHandle: string;
        dragInstructions: string;
        /** Screen-reader announcements; `{name}`, `{day}`. */
        dragStart: string;
        dragOver: string;
        dragEnd: string;
        dragCancel: string;
        boardHint: string;
      };
      slots: {
        pickupLabel: string;
        pickupEmpty: string;
        destLabel: string;
        destEmpty: string;
        addDest: string;
        addAnother: string;
        change: string;
        /** "Leave {date} at {time}". */
        leave: string;
        serviceLabel: string;
        withCar: string;
        withCarHint: string;
        dropPick: string;
        dropPickHint: string;
        returnTime: string;
        detailedPrompt: string;
        detailedCta: string;
        simpleCta: string;
      };
      picker: {
        pickupTitle: string;
        destTitle: string;
        /** "Add a stop to {day}". */
        dayTitle: string;
        close: string;
        onMap: string;
        onMapPickup: string;
        onMapDest: string;
        cancel: string;
      };
      mapExpand: string;
      mapCollapse: string;
      /** Too many places for the time booked. `{drive}`, `{busy}`, `{end}`, `{days}`. */
      dense: {
        simpleBusy: string;
        simpleImpossible: string;
        dayBusy: string;
        dayImpossible: string;
        boardImpossible: string;
        nextDay: string;
        addDay: string;
      };
      nearby: {
        label: string;
        food: string;
        hotel: string;
        sight: string;
        loading: string;
        empty: string;
        error: string;
        /** aria-label: "Add {name} after this stop". */
        add: string;
        close: string;
        source: string;
      };
      pickup: string;
      /** "Stop {n}". */
      stop: string;
      backToPickup: string;
      emptyPickup: string;
      emptyStop: string;
      moveUp: string;
      moveDown: string;
      remove: string;
      /** Name for a point tapped on the map when no address is found. */
      pinnedPoint: string;
      maxPoints: string;
      calculating: string;
      /** "{km} km · about {hours} h driving". */
      distance: string;
      approximate: string;
      errorPoints: string;
    };
    vehicle: {
      heading: string;
      lead: string;
      /** "Up to {n} passengers". */
      capacity: string;
      tooSmall: string;
      suggested: string;
      others: string;
      /** Heading above vehicles with fewer seats than the group: `{n}` passengers. */
      smaller: string;
      names: Record<string, string>;
      errorVehicle: string;
    };
    contact: {
      heading: string;
      lead: string;
      nameLabel: string;
      namePlaceholder: string;
      phoneLabel: string;
      phonePlaceholder: string;
      emailLabel: string;
      emailPlaceholder: string;
      oneOfHint: string;
      noteLabel: string;
      notePlaceholder: string;
      consent: string;
      consentLink: string;
      submit: string;
      submitting: string;
      errorName: string;
      errorMissing: string;
      errorPhone: string;
      errorEmail: string;
      errorSend: string;
    };
    summary: {
      heading: string;
      tripType: string;
      dates: string;
      /** "{days} days". */
      days: string;
      route: string;
      distance: string;
      vehicle: string;
      passengers: string;
      estimate: string;
      estimateEmpty: string;
      /** "Estimate for a {vehicle}". */
      estimateFor: string;
      disclaimerShort: string;
      /** The "this is only an estimate" note, always beside the price. */
      disclaimer: string;
      includes: string;
      notSet: string;
    };
    /** "{amount}đ" / "{amount} VND". */
    priceFormat: string;
    /** Compact range for narrow screens, in millions: "{low} – {high} triệu". */
    priceRangeShort: string;
    success: {
      heading: string;
      body: string;
      urgent: string;
      again: string;
    };
  };

  carRentalDetail: {
    back: string;
    tldrLabel: string;
    ctaHeading: string;
    ctaButton: string;
    relatedHeading: string;
    readMore: string;
  };
};
