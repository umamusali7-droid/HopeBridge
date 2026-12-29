import type { LanguageCode } from '../types';

export interface TranslationDict {
  brand: string;
  nav: {
    howItWorks: string;
    foundations: string;
    helpSomeone: string;
    mission: string;
    contact: string;
    signIn: string;
    dashboard: string;
  };
  hero: {
    kicker: string;
    headline: string;
    description: string;
    ctaHelp: string;
    ctaFind: string;
    ctaRegister: string;
  };
  about: {
    label: string;
    title: string;
    body1: string;
    body2: string;
  };
  howItWorks: {
    label: string;
    title: string;
    subtitle: string;
    disclaimer: string;
    steps: { title: string; body: string }[];
  };
  foundationsSection: {
    label: string;
    title: string;
    subtitle: string;
    viewAll: string;
    sampleNotice: string;
  };
  mission: {
    label: string;
    title: string;
    body: string;
    motto: string;
    pillars: { title: string; body: string }[];
  };
  why: {
    label: string;
    title: string;
    items: { title: string; body: string }[];
  };
  contact: {
    label: string;
    title: string;
    subtitle: string;
    name: string;
    email: string;
    topic: string;
    message: string;
    send: string;
    sent: string;
  };
  helpForm: {
    title: string;
    subtitle: string;
    consentTitle: string;
    consentBody: string;
    consentCheck: string;
    anonymousLabel: string;
    submit: string;
    aiMatch: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  en: {
    brand: 'HopeBridge',
    nav: {
      howItWorks: 'How It Works',
      foundations: 'Foundations',
      helpSomeone: 'Help Someone',
      mission: 'Mission',
      contact: 'Contact',
      signIn: 'Sign In',
      dashboard: 'Dashboard',
    },
    hero: {
      kicker: 'India Referral Network',
      headline: 'Everyone Deserves a Safe Place to Call Home.',
      description:
        'Connecting people experiencing homelessness with verified foundations, shelters and support organizations across India.',
      ctaHelp: 'Help Someone',
      ctaFind: 'Find Foundations',
      ctaRegister: 'Register Your Foundation',
    },
    about: {
      label: 'About HopeBridge',
      title: 'A dignified referral bridge—not a donation site.',
      body1:
        'Many people living on India’s streets lack direct access to verified shelters, elderly care homes, and family support organizations. HopeBridge removes that barrier by helping citizens make respectful, informed referrals.',
      body2:
        'Every organization listed publicly is reviewed before receiving referrals. The individual’s dignity, privacy, and personal choice guide every step of the process.',
    },
    howItWorks: {
      label: 'How It Works',
      title: 'Five respectful steps from connection to care.',
      subtitle: 'Clear handoffs between citizens and verified organizations keep every referral accountable.',
      disclaimer:
        'Important note: Submitting a referral connects you with organizations to explore availability. HopeBridge does not guarantee that every referral results in shelter admission.',
      steps: [
        {
          title: 'Identify someone who wants support',
          body: 'A citizen meets someone experiencing homelessness and respectfully checks whether they would like assistance.',
        },
        {
          title: 'Submit a consent-first referral',
          body: 'Share only the approximate location, age group, and support needed—anonymous referrals are supported.',
        },
        {
          title: 'Match suitable verified foundations',
          body: 'HopeBridge surfaces approved organizations matching the city, state, and type of care required.',
        },
        {
          title: 'Foundation reviews the referral',
          body: 'The assigned organization reviews the request and checks actual bed or accommodation availability.',
        },
        {
          title: 'Confirm availability & coordinate support',
          body: 'The foundation updates the referral status and arranges appropriate next steps securely.',
        },
      ],
    },
    foundationsSection: {
      label: 'Verified Directory',
      title: 'Explore approved foundations and shelters.',
      subtitle: 'Search by city, state, support category, or live demonstration availability.',
      viewAll: 'View All Foundations',
      sampleNotice: 'Listings below are clearly labelled sample profiles for platform demonstration.',
    },
    mission: {
      label: 'Our Mission',
      title: 'Building pathways to safety with respect and transparency.',
      body: 'HopeBridge replaces fragmented word-of-mouth searches with a clear, accountable referral network uniting citizens, verified NGOs, and shelters.',
      motto: 'See a Need. Make a Connection. Build a Better Tomorrow.',
      pillars: [
        {
          title: 'Consent Before Data',
          body: 'No personal information is shared without the individual’s informed consent. Photographs are never required.',
        },
        {
          title: 'Privacy by Default',
          body: 'Exact street locations and personal names are never displayed publicly on maps or trackers.',
        },
        {
          title: 'Verified Organizations Only',
          body: 'Unverified applications stay hidden from public searches and cannot receive sensitive citizen referrals.',
        },
      ],
    },
    why: {
      label: 'Why HopeBridge',
      title: 'Designed for real-world accountability across India.',
      items: [
        {
          title: 'Role-Based Coordination',
          body: 'Dedicated workspaces for citizens, foundation coordinators, and platform administrators.',
        },
        {
          title: 'Transparent Status Tracking',
          body: 'Track every referral with a Request ID across nine clear milestone statuses and full timestamp history.',
        },
        {
          title: 'Honest Availability',
          body: 'Foundations must confirm actual availability before accepting a referral, preventing wasted journeys.',
        },
        {
          title: 'Multilingual Ready',
          body: 'Available in English, Telugu, and Hindi with an extensible architecture for additional Indian languages.',
        },
      ],
    },
    contact: {
      label: 'Contact',
      title: 'Reach the HopeBridge coordination desk.',
      subtitle: 'Questions about foundation verification, reporting an issue, or community partnerships.',
      name: 'Your Name',
      email: 'Email Address',
      topic: 'Topic',
      message: 'Message',
      send: 'Send Message',
      sent: 'Thank you. Your message has been received by our coordination team.',
    },
    helpForm: {
      title: 'Help Someone Find Support',
      subtitle: 'Submit a respectful referral to verified organizations. Only minimum necessary details are requested.',
      consentTitle: 'Informed Consent Required',
      consentBody:
        'Before sharing any details, please ask the person whether they want assistance and consent to this referral. Photographs are never required, and exact locations are never shown publicly.',
      consentCheck: 'I confirm that the individual has expressed interest in assistance and consented to sharing these minimum details.',
      anonymousLabel: 'Submit anonymously (do not collect preferred name or contact details)',
      submit: 'Submit Referral',
      aiMatch: 'Suggest Matches with AI',
    },
  },
  te: {
    brand: 'హోప్‌బ్రిడ్జ్',
    nav: {
      howItWorks: 'ఇది ఎలా పనిచేస్తుంది',
      foundations: 'సంస్థలు',
      helpSomeone: 'సహాయం చేయండి',
      mission: 'మా లక్ష్యం',
      contact: 'సంప్రదించండి',
      signIn: 'సైన్ ఇన్',
      dashboard: 'డాష్‌బోర్డ్',
    },
    hero: {
      kicker: 'భారతదేశ రిఫరల్ నెట్‌వర్క్',
      headline: 'ప్రతి ఒక్కరికీ సురక్షితమైన ఇల్లు ఉండే హక్కు ఉంది.',
      description:
        'నిరాశ్రయులైన వ్యక్తులను భారతదేశంలోని ధృవీకరించబడిన సంస్థలు, ఆశ్రయాలు మరియు సహాయ కేంద్రాలతో అనుసంధానించే వేదిక.',
      ctaHelp: 'ఒకరికి సహాయం చేయండి',
      ctaFind: 'సంస్థలను కనుగొనండి',
      ctaRegister: 'మీ సంస్థను నమోదు చేయండి',
    },
    about: {
      label: 'హోప్‌బ్రిడ్జ్ గురించి',
      title: 'గౌరవప్రదమైన సహాయ వారధి — ఇది విరాళాల వేదిక కాదు.',
      body1:
        'వీధుల్లో నివసించే చాలా మందికి సురక్షిత ఆశ్రయాలు మరియు ధృవీకరించబడిన సంస్థల గురించి సమాచారం ఉండదు. హోప్‌బ్రిడ్జ్ పౌరుల సహాయంతో ఆ అంతరాన్ని తగ్గిస్తుంది.',
      body2:
        'ప్రతి సంస్థను ధృవీకరించిన తర్వాతే ప్రజలకు చూపిస్తాము. ప్రతి అడుగులో వ్యక్తి గౌరవం మరియు గోప్యతకు ప్రాధాన్యత ఇస్తాము.',
    },
    howItWorks: {
      label: 'ఇది ఎలా పనిచేస్తుంది',
      title: 'ఐదు గౌరవప్రదమైన దశలు.',
      subtitle: 'పౌరులు మరియు ధృవీకరించబడిన సంస్థల మధ్య స్పష్టమైన సమన్వయం.',
      disclaimer:
        'ముఖ్య గమనిక: రిఫరల్ పంపడం అందుబాటును తెలుసుకోవడానికి సహాయపడుతుంది. ప్రతి రిఫరల్‌కు ఆశ్రయం ఖచ్చితంగా లభిస్తుందని హామీ ఇవ్వబడదు.',
      steps: [
        { title: 'సహాయం కోరే వ్యక్తిని గుర్తించండి', body: 'వ్యక్తితో గౌరవంగా మాట్లాడి సహాయం కావాలా అని అడగండి.' },
        { title: 'సమ్మతితో రిఫరల్ పంపండి', body: 'సుమారు ప్రాంతం మరియు అవసరమైన సహాయం మాత్రమే నమోదు చేయండి.' },
        { title: 'సరైన ధృవీకరించబడిన సంస్థల గుర్తింపు', body: 'నగరం మరియు సహాయ రకాన్ని బట్టి సంస్థలను చూపిస్తాము.' },
        { title: 'సంస్థ పరిశీలన', body: 'సంస్థ అందుబాటులో ఉన్న వసతిని పరిశీలిస్తుంది.' },
        { title: 'నిర్ధారణ మరియు సహాయం', body: 'సంస్థ స్థితిని నవీకరించి తదుపరి సహాయాన్ని సమన్వయం చేస్తుంది.' },
      ],
    },
    foundationsSection: {
      label: 'ధృవీకరించబడిన జాబితా',
      title: 'ఆమోదించబడిన సంస్థలు మరియు ఆశ్రయాలు.',
      subtitle: 'నగరం, రాష్ట్రం మరియు సేవల ద్వారా శోధించండి.',
      viewAll: 'అన్ని సంస్థలను చూడండి',
      sampleNotice: 'క్రింది వివరాలు ప్రదర్శన కోసం రూపొందించబడిన నమూనా సంస్థలు మాత్రమే.',
    },
    mission: {
      label: 'మా లక్ష్యం',
      title: 'గౌరవం మరియు పారదర్శకతతో సురక్షిత మార్గాలు.',
      body: 'ధృవీకరించబడిన NGOలు, ఆశ్రయాలు మరియు పౌరులను ఒకే స్పష్టమైన వేదికపై కలపడం.',
      motto: 'అవసరాన్ని గుర్తించండి. సంబంధం ఏర్పరచండి. మెరుగైన రేపటిని నిర్మించండి.',
      pillars: [
        { title: 'సమ్మతికి మొదటి ప్రాధాన్యత', body: 'వ్యక్తి అనుమతి లేకుండా వ్యక్తిగత సమాచారం పంచబడదు.' },
        { title: 'గోప్యత రక్షణ', body: 'ఖచ్చితమైన చిరునామా మరియు పేర్లు ప్రజలకు బహిర్గతం చేయబడవు.' },
        { title: 'ధృవీకరించబడిన సంస్థలు మాత్రమే', body: 'ఆమోదం పొందని సంస్థలు శోధనలో కనిపించవు.' },
      ],
    },
    why: {
      label: 'ఎందుకు హోప్‌బ్రిడ్జ్',
      title: 'భారతదేశంలో బాధ్యతాయుతమైన సహాయ వ్యవస్థ.',
      items: [
        { title: 'పాత్రల ఆధారిత డాష్‌బోర్డ్‌లు', body: 'పౌరులు, సంస్థలు మరియు అడ్మిన్‌ల కోసం ప్రత్యేక విభాగాలు.' },
        { title: 'పారదర్శక స్థితి ట్రాకింగ్', body: 'రిక్వెస్ట్ ఐడీ ద్వారా ప్రతి అడుగును ట్రాక్ చేయండి.' },
        { title: 'నిజమైన అందుబాటు నిర్ధారణ', body: 'రిఫరల్ అంగీకరించే ముందు సంస్థలు ఖాళీలను నిర్ధారించాలి.' },
        { title: 'బహుభాషా మద్దతు', body: 'ఇంగ్లీష్, తెలుగు మరియు హిందీ భాషలలో అందుబాటులో ఉంది.' },
      ],
    },
    contact: {
      label: 'సంప్రదించండి',
      title: 'హోప్‌బ్రిడ్జ్ బృందాన్ని సంప్రదించండి.',
      subtitle: 'సంస్థ ధృవీకరణ లేదా సహాయ వివరాల కోసం మాకు సందేశం పంపండి.',
      name: 'మీ పేరు',
      email: 'ఇమెయిల్ చిరునామా',
      topic: 'విషయం',
      message: 'సందేశం',
      send: 'సందేశం పంపండి',
      sent: 'ధన్యవాదాలు. మీ సందేశం మా బృందానికి చేరింది.',
    },
    helpForm: {
      title: 'ఒకరికి సహాయం చేయడానికి రిఫరల్ పంపండి',
      subtitle: 'కనీస అవసరమైన వివరాలను మాత్రమే నమోదు చేయండి.',
      consentTitle: 'ముందస్తు సమ్మతి తప్పనిసరి',
      consentBody:
        'సమాచారం పంచే ముందు ఆ వ్యక్తికి సహాయం కావాలా అని అడిగి సమ్మతి పొందండి. ఫోటోలు అవసరం లేదు.',
      consentCheck: 'ఆ వ్యక్తి సహాయం పట్ల ఆసక్తి చూపారని మరియు ఈ కనీస వివరాలను పంచడానికి సమ్మతించారని నేను ధృవీకరిస్తున్నాను.',
      anonymousLabel: 'అజ్ఞాతంగా సమర్పించండి (పేరు లేదా ఫోన్ వివరాలు వద్దు)',
      submit: 'రిఫరల్ సమర్పించండి',
      aiMatch: 'AI ద్వారా సరిపోలే సంస్థలు',
    },
  },
  hi: {
    brand: 'होपब्रिज',
    nav: {
      howItWorks: 'यह कैसे काम करता है',
      foundations: 'संस्थाएँ',
      helpSomeone: 'मदद करें',
      mission: 'हमारा मिशन',
      contact: 'संपर्क करें',
      signIn: 'साइन इन',
      dashboard: 'डैशबोर्ड',
    },
    hero: {
      kicker: 'भारत रेफरल नेटवर्क',
      headline: 'हर किसी को सुरक्षित घर कहलाने योग्य जगह मिलनी चाहिए।',
      description:
        'बेघर और ज़रूरतमंद लोगों को भारत भर के सत्यापित फ़ाउंडेशन, आश्रयों और सहायता संगठनों से जोड़ने वाला मंच।',
      ctaHelp: 'किसी की मदद करें',
      ctaFind: 'संस्थाएँ खोजें',
      ctaRegister: 'अपना फ़ाउंडेशन पंजीकृत करें',
    },
    about: {
      label: 'होपब्रिज के बारे में',
      title: 'सम्मानजनक रेफरल सेतु — यह दान मंच नहीं है।',
      body1:
        'सड़कों पर रहने वाले अनेक लोगों की सत्यापित आश्रयों और सहायता संस्थाओं तक पहुँच नहीं होती। होपब्रिज नागरिकों को सुरक्षित और सम्मानजनक रेफरल भेजने में मदद करता है।',
      body2:
        'सार्वजनिक खोज में केवल सत्यापित संस्थाएँ ही दिखाई जाती हैं। हर कदम पर व्यक्ति की गरिमा और गोपनीयता का ध्यान रखा जाता है।',
    },
    howItWorks: {
      label: 'यह कैसे काम करता है',
      title: 'सहायता तक पहुँचने के पाँच सम्मानजनक चरण।',
      subtitle: 'नागरिकों और सत्यापित संस्थाओं के बीच पारदर्शी समन्वय।',
      disclaimer:
        'महत्वपूर्ण सूचना: रेफरल भेजने से संस्था से उपलब्धता की जाँच की जाती है। हर रेफरल पर आश्रय मिलने की गारंटी नहीं है।',
      steps: [
        { title: 'सहायता चाहने वाले व्यक्ति की पहचान करें', body: 'सम्मानपूर्वक बात करके जानें कि क्या व्यक्ति सहायता चाहता है।' },
        { title: 'सहमति के साथ रेफरल भेजें', body: 'केवल अनुमानित स्थान और आवश्यक सहायता साझा करें।' },
        { title: 'सत्यापित संस्थाओं का मिलान', body: 'शहर और ज़रूरत के अनुसार उपयुक्त संस्थाएँ चुनी जाती हैं।' },
        { title: 'संस्था द्वारा समीक्षा', body: 'संस्था वास्तविक उपलब्धता की जाँच करती है।' },
        { title: 'पुष्टि और सहायता समन्वय', body: 'संस्था स्थिति अपडेट करके उचित संपर्क की व्यवस्था करती है।' },
      ],
    },
    foundationsSection: {
      label: 'सत्यापित निर्देशिका',
      title: 'स्वीकृत फ़ाउंडेशन और आश्रय खोजें।',
      subtitle: 'शहर, राज्य और सहायता श्रेणी के अनुसार फ़िल्टर करें।',
      viewAll: 'सभी संस्थाएँ देखें',
      sampleNotice: 'नीचे दी गई संस्थाएँ केवल प्रदर्शन हेतु नमूना सूची हैं।',
    },
    mission: {
      label: 'हमारा मिशन',
      title: 'सम्मान और पारदर्शिता के साथ सुरक्षित मार्ग।',
      body: 'नागरिकों, सत्यापित एनजीओ और आश्रयों को एक विश्वसनीय रेफरल मंच पर जोड़ना।',
      motto: 'ज़रूरत को पहचानें। संपर्क बनाएँ। बेहतर कल का निर्माण करें।',
      pillars: [
        { title: 'डेटा से पहले सहमति', body: 'व्यक्ति की सहमति के बिना कोई जानकारी साझा नहीं की जाती।' },
        { title: 'डिफ़ॉल्ट गोपनीयता', body: 'सटीक स्थान और नाम कभी सार्वजनिक रूप से नहीं दिखाए जाते।' },
        { title: 'केवल सत्यापित संस्थाएँ', body: 'अस्वीकृत या लंबित संस्थाएँ सार्वजनिक खोज में नहीं आतीं।' },
      ],
    },
    why: {
      label: 'होपब्रिज क्यों',
      title: 'भारत में ज़िम्मेदार और पारदर्शी सहायता प्रणाली।',
      items: [
        { title: 'भूमिका-आधारित डैशबोर्ड', body: 'नागरिक, संस्था और व्यवस्थापक के लिए अलग कार्यक्षेत्र।' },
        { title: 'स्पष्ट स्थिति ट्रैकिंग', body: 'रिक्वेस्ट आईडी से नौ स्पष्ट चरणों में ट्रैकिंग।' },
        { title: 'उपलब्धता की पुष्टि', body: 'रेफरल स्वीकारने से पहले वास्तविक जगह की पुष्टि अनिवार्य है।' },
        { title: 'बहुभाषी समर्थन', body: 'अंग्रेज़ी, तेलुगु और हिंदी भाषाओं में उपलब्ध।' },
      ],
    },
    contact: {
      label: 'संपर्क करें',
      title: 'होपब्रिज समन्वय टीम से संपर्क करें।',
      subtitle: 'संस्था सत्यापन, समस्या रिपोर्ट या सहयोग से जुड़े प्रश्न।',
      name: 'आपका नाम',
      email: 'ईमेल पता',
      topic: 'विषय',
      message: 'संदेश',
      send: 'संदेश भेजें',
      sent: 'धन्यवाद। आपका संदेश हमें प्राप्त हो गया है।',
    },
    helpForm: {
      title: 'किसी की मदद के लिए रेफरल भेजें',
      subtitle: 'केवल न्यूनतम आवश्यक जानकारी ही दर्ज करें।',
      consentTitle: 'सूचित सहमति आवश्यक है',
      consentBody:
        'विवरण साझा करने से पहले व्यक्ति से उनकी सहमति अवश्य लें। फ़ोटोग्राफ़ की आवश्यकता नहीं है।',
      consentCheck: 'मैं पुष्टि करता/करती हूँ कि व्यक्ति ने सहायता में रुचि दिखाई है और न्यूनतम विवरण साझा करने की सहमति दी है।',
      anonymousLabel: 'गुमनाम रूप से सबमिट करें (नाम या संपर्क विवरण न लें)',
      submit: 'रेफरल सबमिट करें',
      aiMatch: 'AI से उपयुक्त संस्थाएँ सुझाएँ',
    },
  },
};
