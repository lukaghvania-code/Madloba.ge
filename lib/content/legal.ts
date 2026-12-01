import type { Locale } from "@/lib/i18n/config";

export type LegalKey =
  | "terms"
  | "privacy"
  | "seller-agreement"
  | "listing-rules"
  | "cookies"
  | "advertising";

export type LegalDoc = { sections: { h: string; b: string[] }[] };

const UPDATED = "2026-11-01";

const EN: Record<LegalKey, LegalDoc> = {
  terms: {
    sections: [
      {
        h: "1. What Bazari is",
        b: [
          "Bazari is an online discovery platform that helps customers find products, services and businesses offered by independent third-party sellers in Georgia.",
          "We do not own, manufacture, store, sell or deliver the items and services listed. We are not a party to any agreement between a customer and a seller.",
        ],
      },
      {
        h: "2. Your account",
        b: [
          "You must provide accurate information, keep your credentials confidential and are responsible for activity under your account.",
          "Accounts may be suspended if they breach these terms, the Listing Rules or applicable law.",
        ],
      },
      {
        h: "3. Listings and third parties",
        b: [
          "Each listing is created and controlled by the seller. Prices, availability, descriptions and contact details are provided by the seller and may change without notice.",
          "A verification badge means an administrator reviewed business information. It is not a guarantee of product quality, legality or fulfilment.",
        ],
      },
      {
        h: "4. Liability",
        b: [
          "To the extent permitted by Georgian law, Bazari is not liable for the products, services, prices, payments, delivery, warranties or conduct of sellers or customers.",
          "We are responsible for operating the platform, moderating listings within our rules, and protecting personal data we control.",
        ],
      },
      {
        h: "5. Changes and applicable law",
        b: [
          "We may update these terms; material changes will be announced on this page with a new effective date.",
          "These terms are governed by the laws of Georgia, and disputes are subject to the competent courts of Georgia.",
        ],
      },
    ],
  },
  privacy: {
    sections: [
      {
        h: "1. Data we collect",
        b: [
          "Account data (name, email, phone, password hash), seller business details you submit, listings and uploaded images.",
          "Interaction data: inquiries you send, listings you save, sellers you follow, and aggregate counters for views and outbound clicks.",
        ],
      },
      {
        h: "2. How we use data",
        b: [
          "To operate accounts, publish listings, deliver your inquiries to sellers and provide referral statistics to sellers.",
          "To moderate content, prevent abuse and improve the marketplace. We do not sell personal data.",
        ],
      },
      {
        h: "3. Analytics and cookies",
        b: [
          "View and click statistics are aggregated. We store a salted, daily-rotated hash of technical request data instead of raw IP addresses.",
          "Session cookies keep you signed in. See the Cookie Policy for details and controls.",
        ],
      },
      {
        h: "4. Your rights",
        b: [
          "You may request access, correction or deletion of your personal data, and object to certain processing, in line with Georgian personal data protection law.",
          "Contact us using the details on the Contact page; we respond within the period required by law.",
        ],
      },
      {
        h: "5. Retention and security",
        b: [
          "We keep account and listing data while the account is active and for the period required for legal, tax and dispute purposes.",
          "Access to administrative data is restricted to authorised staff and recorded in an audit trail.",
        ],
      },
    ],
  },
  "seller-agreement": {
    sections: [
      {
        h: "1. Your status as a seller",
        b: [
          "You act as an independent seller or service provider. This agreement does not create employment, agency, partnership or franchise.",
          "You are responsible for your listings, prices, taxes, invoicing, customer communication, payment, delivery, returns, warranties and service fulfilment.",
        ],
      },
      {
        h: "2. Listings and moderation",
        b: [
          "You must publish accurate listings with the correct category, price, availability and contact details, and follow the Listing Rules.",
          "We may review, edit for formatting, reject or remove listings that breach our rules, and record the reason for the seller.",
        ],
      },
      {
        h: "3. Verification",
        b: [
          "Verification is optional. You submit business details, an administrator reviews them, and the badge appears only after approval.",
          "The badge may be revoked if information becomes inaccurate. Verification does not transfer any responsibility for your products or services to Bazari.",
        ],
      },
      {
        h: "4. Fees and promotions",
        b: [
          "Creating a profile and publishing listings is currently free. Paid placements, subscriptions or referral commissions require a separate written agreement.",
          "No payment collection, escrow or commission is active on the platform in this configuration.",
        ],
      },
      {
        h: "5. Suspension and termination",
        b: [
          "You may close your account at any time. We may suspend or terminate accounts that breach this agreement or the law.",
          "Content that was published may remain in archived moderation records for compliance purposes.",
        ],
      },
    ],
  },
  "listing-rules": {
    sections: [
      {
        h: "1. What may be listed",
        b: [
          "Physical products, handmade goods, professional and local services, accommodation, food businesses, events and other approved categories.",
          "Each listing should describe one distinct offer and belong to the correct category and location.",
        ],
      },
      {
        h: "2. Prohibited content",
        b: [
          "No illegal goods or services, weapons, drugs, counterfeit products, stolen goods, adult content, live animals for sale, financial or medical claims that cannot be substantiated, or content that infringes rights.",
          "No misleading prices, fake discounts, fabricated verification claims or duplicate listings intended to manipulate search results.",
        ],
      },
      {
        h: "3. Accuracy",
        b: [
          "Prices, availability, contact information and specifications must be accurate at the time of publication and updated when they change.",
          "Photos must show the actual product or service offered and must be owned or licensed by the seller.",
        ],
      },
      {
        h: "4. Enforcement",
        b: [
          "Reported listings are reviewed by our moderation team. We may reject, unpublish, archive or restrict listings and accounts.",
          "Repeated breaches may lead to permanent removal and loss of access.",
        ],
      },
    ],
  },
  cookies: {
    sections: [
      {
        h: "1. What cookies we use",
        b: [
          "A session cookie keeps you logged in. It is httpOnly, same-site and expires after the session period or on logout.",
          "A language cookie remembers your selected interface language.",
        ],
      },
      {
        h: "2. Analytics",
        b: [
          "We measure listing views and outbound clicks with aggregate counters and a salted daily hash, without advertising trackers or cross-site profiling.",
          "Seller dashboards show aggregate statistics only; individual visitors are not identified.",
        ],
      },
      {
        h: "3. Managing cookies",
        b: [
          "You can block or delete cookies in your browser settings. Blocking the session cookie prevents sign-in.",
          "Blocking the language cookie makes the site default to Georgian when you open it.",
        ],
      },
    ],
  },
  advertising: {
    sections: [
      {
        h: "1. Promotional placements",
        b: [
          "Banners, promoted listings, sponsored seller cards and homepage collections are labelled as advertising or as featured placements.",
          "Placements are managed by administrators and can be removed if content does not meet our standards.",
        ],
      },
      {
        h: "2. Content standards",
        b: [
          "Advertising must be clearly attributable, lawful and consistent with the Listing Rules. We do not accept advertising for prohibited goods or services.",
          "Prices, claims and availability in advertising must be accurate.",
        ],
      },
      {
        h: "3. Commercial terms",
        b: [
          "Paid advertising, subscriptions and referral commissions require a separate written agreement and are not active in this deployment.",
          "No payment collection is enabled on the platform without explicit configuration by the operator.",
        ],
      },
    ],
  },
};

const KA: Record<LegalKey, LegalDoc> = {
  terms: {
    sections: [
      {
        h: "1. რა არის ბაზარი",
        b: [
          "ბაზარი ონლაინ აღმოჩენის პლატფორმაა, რომელიც ეხმარება მომხმარებლებს იპოვონ დამოუკიდებელი მესამე მხარე გამყიდველების პროდუქტები, სერვისები და ბიზნესები საქართველოში.",
          "ჩვენ არ ვფლობთ, არ ვამზადებთ, არ ვინახავთ, არ ვყიდით და არ ვაწვდით აქ განთავსებულ პროდუქტებსა და სერვისებს. არ ვართ მომხმარებელსა და გამყიდველს შორის შეთანხმების მხარე.",
        ],
      },
      {
        h: "2. შენი ანგარიში",
        b: [
          "ვალდებული ხარ მიუთითო ზუსტი ინფორმაცია, შეინახო მონაცემები კონფიდენციალურად და პასუხისმგებელი ხარ ანგარიშზე მიმდინარე აქტივობაზე.",
          "ანგარიში შეიძლება შეჩერდეს ამ წესების, განცხადებების წესების ან კანონის დარღვევისას.",
        ],
      },
      {
        h: "3. განცხადებები და მესამე მხარეები",
        b: [
          "ყოველ განცხადებას ქმნის და აკონტროლებს გამყიდველი. ფასები, ხელმისაწვდომობა, აღწერები და საკონტაქტო მონაცემები გამყიდველის მიერაა მოწოდებული და შეიძლება შეიცვალოს წინასწარი შეტყობინების გარეშე.",
          "დადასტურების ნიშანი ნიშნავს, რომ ადმინისტრატორმა ბიზნეს მონაცემები განიხილა. ეს არ არის პროდუქტის ხარისხის, კანონიერების ან შესრულების გარანტია.",
        ],
      },
      {
        h: "4. პასუხისმგებლობა",
        b: [
          "საქართველოს კანონმდებლობით დაშვებულ ფარგლებში ბაზარი არ არის პასუხისმგებელი გამყიდველების ან მომხმარებლების პროდუქტებზე, სერვისებზე, ფასებზე, გადახდებზე, მიწოდებაზე, გარანტიებსა და ქცევაზე.",
          "ჩვენ პასუხისმგებელი ვართ პლატფორმის მუშაობაზე, ჩვენი წესებით განცხადებების მოდერაციაზე და ჩვენს მიერ კონტროლირებულ პირად მონაცემთა დაცვაზე.",
        ],
      },
      {
        h: "5. ცვლილებები და მოქმედი კანონი",
        b: [
          "შეგვიძლია განვაახლოთ ეს წესები; მნიშვნელოვანი ცვლილებები გამოქვეყნდება ამ გვერდზე ახალი თარიღით.",
          "წესებზე ვრცელდება საქართველოს კანონმდებლობა და დავები განიხილება საქართველოს კომპეტენტურ სასამართლოებში.",
        ],
      },
    ],
  },
  privacy: {
    sections: [
      {
        h: "1. რა მონაცემებს ვაგროვებთ",
        b: [
          "ანგარიშის მონაცემები (სახელი, ელფოსტა, ტელეფონი, პაროლის ჰეში), შენ მიერ წარდგენილი ბიზნეს მონაცემები, განცხადებები და ატვირთული სურათები.",
          "ურთიერთქმედების მონაცემები: გაგზავნილი მოთხოვნები, შენახული განცხადებები, გამოწერილი გამყიდველები და ნახვებისა და გარე გადასვლების ჯამური მრიცხველები.",
        ],
      },
      {
        h: "2. როგორ ვიყენებთ მონაცემებს",
        b: [
          "ანგარიშების მართვისთვის, განცხადებების გამოქვეყნებისთვის, შენი მოთხოვნების გამყიდველამდე მიტანისა და გამყიდველისთვის სტატისტიკის მიწოდებისთვის.",
          "კონტენტის მოდერაციისთვის, ბოროტად გამოყენების თავიდან ასაცილებლად და მარკეტპლეისის გასაუმჯობესებლად. ჩვენ არ ვყიდით პირად მონაცემებს.",
        ],
      },
      {
        h: "3. ანალიტიკა და ქუქიები",
        b: [
          "ნახვებისა და გადასვლების სტატისტიკა ჯამურია. ნედლი IP მისამართის ნაცვლად ვინახავთ ტექნიკური მონაცემების დამარილებულ, დღიურად შეცვლილ ჰეშს.",
          "სესიის ქუქიები ინარჩუნებს ავტორიზაციას. დეტალები იხილე ქუქიების პოლიტიკაში.",
        ],
      },
      {
        h: "4. შენი უფლებები",
        b: [
          "შეგიძლია მოითხოვო პირად მონაცემებზე წვდომა, შესწორება ან წაშლა და გააპროტესტო გარკვეული დამუშავება, საქართველოს პირად მონაცემთა დაცვის კანონმდებლობის შესაბამისად.",
          "დაგვიკავშირდი კონტაქტის გვერდზე მოცემული მონაცემებით; ვპასუხობთ კანონით დადგენილ ვადაში.",
        ],
      },
      {
        h: "5. შენახვა და უსაფრთხოება",
        b: [
          "ანგარიშისა და განცხადებების მონაცემებს ვინახავთ ანგარიშის აქტიურობის პერიოდში და კანონით, საგადასახადო და სასამართლო საჭიროებებისთვის საჭირო ვადაში.",
          "ადმინისტრაციულ მონაცემებზე წვდომა შეზღუდულია უფლებამოსილი პერსონალისთვის და აღირიცხება აუდიტის ჟურნალში.",
        ],
      },
    ],
  },
  "seller-agreement": {
    sections: [
      {
        h: "1. შენი სტატუსი გამყიდველად",
        b: [
          "მოქმედებ როგორც დამოუკიდებელი გამყიდველი ან სერვისის მომწოდებელი. ეს შეთანხმება არ ქმნის დასაქმებას, სააგენტოს, პარტნიორობას ან ფრანშიზას.",
          "პასუხისმგებელი ხარ განცხადებებზე, ფასებზე, გადასახადებზე, ინვოისებზე, მომხმარებელთან კომუნიკაციაზე, გადახდაზე, მიწოდებაზე, დაბრუნებაზე, გარანტიასა და მომსახურების შესრულებაზე.",
        ],
      },
      {
        h: "2. განცხადებები და მოდერაცია",
        b: [
          "ვალდებული ხარ გამოაქვეყნო ზუსტი განცხადებები სწორი კატეგორიით, ფასით, ხელმისაწვდომობითა და საკონტაქტო მონაცემებით და დაიცვა განცხადებების წესები.",
          "შეგვიძლია განვიხილოთ, ფორმატირებისთვის შევცვალოთ, უარვყოთ ან მოვხსნათ წესების დამრღვევი განცხადებები და მიზეზი მივუთითოთ გამყიდველს.",
        ],
      },
      {
        h: "3. დადასტურება",
        b: [
          "დადასტურება არასავალდებულოა. წარადგენ ბიზნეს მონაცემებს, ადმინისტრატორი განიხილავს და ნიშანი მხოლოდ დამტკიცების შემდეგ ჩნდება.",
          "ნიშანი შეიძლება გაუქმდეს, თუ ინფორმაცია არაზუსტი გახდა. დადასტურება არ გადააქვს შენი პროდუქტის ან სერვისის პასუხისმგებლობა ბაზარზე.",
        ],
      },
      {
        h: "4. ფასები და წამოწევები",
        b: [
          "პროფილის შექმნა და განცხადებების გამოქვეყნება ამჟამად უფასოა. ფასიანი განთავსება, გამოწერა ან რეფერალური კომისია მოითხოვს ცალკე წერილობით შეთანხმებას.",
          "ამ კონფიგურაციაში პლატფორმაზე გადახდების აღება, ესქროუ და კომისია არ მოქმედებს.",
        ],
      },
      {
        h: "5. შეჩერება და შეწყვეტა",
        b: [
          "შეგიძლია ანგარიში ნებისმიერ დროს დახურო. ჩვენ შეგვიძლია შევაჩეროთ ან შევწყვიტოთ ანგარიშები, რომლებიც არღვევენ ამ შეთანხმებას ან კანონს.",
          "გამოქვეყნებული კონტენტი შეიძლება დარჩეს საარქივო მოდერაციის ჩანაწერებში შესაბამისობის მიზნით.",
        ],
      },
    ],
  },
  "listing-rules": {
    sections: [
      {
        h: "1. რა შეიძლება განთავსდეს",
        b: [
          "ფიზიკური პროდუქტები, ხელნაკეთი ნივთები, პროფესიონალური და ადგილობრივი სერვისები, განთავსება, კვების ბიზნესი, ღონისძიებები და სხვა დამტკიცებული კატეგორიები.",
          "თითოეული განცხადება უნდა აღწერდეს ერთ კონკრეტულ შეთავაზებას და იყოს სწორ კატეგორიასა და მდებარეობაში.",
        ],
      },
      {
        h: "2. აკრძალული კონტენტი",
        b: [
          "აკრძალულია უკანონო პროდუქტი და სერვისი, იარაღი, ნარკოტიკები, ყალბი პროდუქტი, მოპარული ნივთი, სექსუალური კონტენტი, ცოცხალი ცხოველების გაყიდვა, დაუსაბუთებელი ფინანსური ან სამედიცინო მტკიცებები და უფლებების დამრღვევი კონტენტი.",
          "აკრძალულია შეცდომაში შემყვანი ფასები, ყალბი ფასდაკლებები, გამოგონილი დადასტურების მტკიცებები და დუბლირებული განცხადებები ძიების შედეგების მანიპულირებისთვის.",
        ],
      },
      {
        h: "3. სიზუსტე",
        b: [
          "ფასები, ხელმისაწვდომობა, საკონტაქტო ინფორმაცია და მახასიათებლები უნდა იყოს ზუსტი გამოქვეყნების მომენტში და განახლდეს ცვლილებისას.",
          "ფოტოებმა უნდა ასახოს რეალურად შეთავაზებული პროდუქტი ან სერვისი და ეკუთვნოდეს გამყიდველს ან ჰქონდეს ლიცენზია.",
        ],
      },
      {
        h: "4. აღსრულება",
        b: [
          "დაფიქსირებულ განცხადებებს განიხილავს ჩვენი მოდერაციის გუნდი. შეგვიძლია უარვყოთ, მოვხსნათ, დავაარქივოთ ან შევზღუდოთ განცხადებები და ანგარიშები.",
          "განმეორებით დარღვევებს შეიძლება მოჰყვეს სამუდამო მოშორება და წვდომის დაკარგვა.",
        ],
      },
    ],
  },
  cookies: {
    sections: [
      {
        h: "1. რა ქუქიებს ვიყენებთ",
        b: [
          "სესიის ქუქია ინარჩუნებს ავტორიზაციას. ის httpOnly და same-site არის და იწურება სესიის ან გასვლის შემდეგ.",
          "ენის ქუქია იმახსოვრებს არჩეულ ინტერფეისის ენას.",
        ],
      },
      {
        h: "2. ანალიტიკა",
        b: [
          "განცხადებების ნახვებსა და გარე გადასვლებს ვზომავთ ჯამური მრიცხველებითა და დამარილებული დღიური ჰეშით, სარეკლამო ტრეკერებისა და ჯვარედინი პროფილირების გარეშე.",
          "გამყიდველის პანელი აჩვენებს მხოლოდ ჯამურ სტატისტიკას; ცალკეული ვიზიტორები არ იდენტიფიცირდება.",
        ],
      },
      {
        h: "3. ქუქიების მართვა",
        b: [
          "ბრაუზერის პარამეტრებში შეგიძლია ქუქიების დაბლოკვა ან წაშლა. სესიის ქუქიის დაბლოკვა ხელს უშლის ავტორიზაციას.",
          "ენის ქუქიის დაბლოკვისას საიტი ნაგულისხმევად ქართულად გაიხსნება.",
        ],
      },
    ],
  },
  advertising: {
    sections: [
      {
        h: "1. სარეკლამო განთავსება",
        b: [
          "ბანერები, წამოწეული განცხადებები, სპონსორი გამყიდველის ბარათები და მთავარი გვერდის კოლექციები მონიშნულია როგორც რეკლამა ან გამორჩეული განთავსება.",
          "განთავსებას მართავს ადმინისტრატორი და შეიძლება მოიხსნას, თუ კონტენტი არ აკმაყოფილებს სტანდარტებს.",
        ],
      },
      {
        h: "2. კონტენტის სტანდარტები",
        b: [
          "რეკლამა უნდა იყოს მკაფიოდ ატრიბუტირებადი, კანონიერი და შეესაბამებოდეს განცხადებების წესებს. აკრძალული პროდუქტის რეკლამა არ მიიღება.",
          "რეკლამაში მოცემული ფასები, მტკიცებები და ხელმისაწვდომობა უნდა იყოს ზუსტი.",
        ],
      },
      {
        h: "3. კომერციული პირობები",
        b: [
          "ფასიანი რეკლამა, გამოწერა და რეფერალური კომისია მოითხოვს ცალკე წერილობით შეთანხმებას და ამ განლაგებაში არ არის აქტიური.",
          "პლატფორმაზე გადახდების აღება არ არის ჩართული ოპერატორის მკაფიო კონფიგურაციის გარეშე.",
        ],
      },
    ],
  },
};

const RU: Record<LegalKey, LegalDoc> = {
  terms: {
    sections: [
      {
        h: "1. Что такое Базари",
        b: [
          "Базари — онлайн-платформа для поиска, которая помогает покупателям находить товары, услуги и компании независимых третьих сторон в Грузии.",
          "Мы не владеем, не производим, не храним, не продаём и не доставляем размещённые товары и услуги. Мы не являемся стороной соглашения между покупателем и продавцом.",
        ],
      },
      {
        h: "2. Ваш аккаунт",
        b: [
          "Вы обязаны указывать достоверные данные, хранить учётные данные в тайне и отвечаете за действия в своём аккаунте.",
          "Аккаунт может быть приостановлен при нарушении этих условий, Правил объявлений или закона.",
        ],
      },
      {
        h: "3. Объявления и третьи стороны",
        b: [
          "Каждое объявление создаёт и контролирует продавец. Цены, наличие, описания и контакты предоставлены продавцом и могут меняться без уведомления.",
          "Значок проверки означает, что администратор рассмотрел данные компании. Это не гарантия качества, законности или исполнения.",
        ],
      },
      {
        h: "4. Ответственность",
        b: [
          "В пределах, разрешённых законодательством Грузии, Базари не отвечает за товары, услуги, цены, платежи, доставку, гарантии и поведение продавцов или покупателей.",
          "Мы отвечаем за работу платформы, модерацию объявлений по нашим правилам и защиту персональных данных, которые контролируем.",
        ],
      },
      {
        h: "5. Изменения и применимое право",
        b: [
          "Мы можем обновлять эти условия; существенные изменения публикуются на этой странице с новой датой.",
          "К условиям применяется законодательство Грузии, споры рассматривают компетентные суды Грузии.",
        ],
      },
    ],
  },
  privacy: {
    sections: [
      {
        h: "1. Какие данные мы собираем",
        b: [
          "Данные аккаунта (имя, email, телефон, хеш пароля), данные компании, которые вы предоставляете, объявления и загруженные изображения.",
          "Данные взаимодействий: отправленные запросы, сохранённые объявления, подписки на продавцов и агрегированные счётчики просмотров и переходов.",
        ],
      },
      {
        h: "2. Как мы используем данные",
        b: [
          "Для работы аккаунтов, публикации объявлений, доставки запросов продавцу и предоставления продавцам статистики переходов.",
          "Для модерации, предотвращения злоупотреблений и улучшения платформы. Мы не продаём персональные данные.",
        ],
      },
      {
        h: "3. Аналитика и cookies",
        b: [
          "Статистика просмотров и переходов агрегирована. Вместо сырых IP-адресов мы храним солёный хеш технических данных, обновляемый ежедневно.",
          "Сессионные cookies сохраняют вход. Подробности — в Политике cookies.",
        ],
      },
      {
        h: "4. Ваши права",
        b: [
          "Вы можете запросить доступ, исправление или удаление персональных данных и возразить против обработки в соответствии с законодательством Грузии о защите персональных данных.",
          "Свяжитесь с нами по данным на странице контактов; мы отвечаем в срок, установленный законом.",
        ],
      },
      {
        h: "5. Хранение и безопасность",
        b: [
          "Данные аккаунта и объявлений хранятся, пока аккаунт активен, и в течение срока, необходимого для правовых, налоговых и спорных целей.",
          "Доступ к административным данным ограничен уполномоченными сотрудниками и фиксируется в журнале аудита.",
        ],
      },
    ],
  },
  "seller-agreement": {
    sections: [
      {
        h: "1. Ваш статус продавца",
        b: [
          "Вы действуете как независимый продавец или поставщик услуг. Это соглашение не создаёт трудовых, агентских, партнёрских или франчайзинговых отношений.",
          "Вы отвечаете за объявления, цены, налоги, счета, общение с покупателем, оплату, доставку, возвраты, гарантии и исполнение услуг.",
        ],
      },
      {
        h: "2. Объявления и модерация",
        b: [
          "Вы обязаны публиковать точные объявления с правильной категорией, ценой, наличием и контактами и соблюдать Правила объявлений.",
          "Мы можем проверять, редактировать оформление, отклонять или удалять нарушающие правила объявления и указывать продавцу причину.",
        ],
      },
      {
        h: "3. Проверка",
        b: [
          "Проверка необязательна. Вы предоставляете данные компании, администратор их рассматривает, и значок появляется только после одобрения.",
          "Значок может быть отозван, если данные стали неточными. Проверка не переносит ответственность за ваши товары и услуги на Базари.",
        ],
      },
      {
        h: "4. Сборы и продвижение",
        b: [
          "Создание профиля и публикация объявлений сейчас бесплатны. Платное размещение, подписки или реферальные комиссии требуют отдельного письменного соглашения.",
          "В этой конфигурации приём платежей, эскроу и комиссии на платформе не активны.",
        ],
      },
      {
        h: "5. Приостановка и прекращение",
        b: [
          "Вы можете закрыть аккаунт в любое время. Мы можем приостановить или прекратить аккаунты, нарушающие это соглашение или закон.",
          "Опубликованный контент может оставаться в архивных записях модерации для целей соответствия.",
        ],
      },
    ],
  },
  "listing-rules": {
    sections: [
      {
        h: "1. Что можно размещать",
        b: [
          "Физические товары, изделия ручной работы, профессиональные и местные услуги, жильё, общепит, события и другие одобренные категории.",
          "Каждое объявление должно описывать одно конкретное предложение и находиться в правильной категории и локации.",
        ],
      },
      {
        h: "2. Запрещённый контент",
        b: [
          "Запрещены незаконные товары и услуги, оружие, наркотики, подделки, краденые вещи, контент для взрослых, продажа живых животных, необоснованные финансовые или медицинские заявления и нарушение прав.",
          "Запрещены вводящие в заблуждение цены, фальшивые скидки, выдуманные заявления о проверке и дублирующие объявления для манипуляции поиском.",
        ],
      },
      {
        h: "3. Точность",
        b: [
          "Цены, наличие, контакты и характеристики должны быть точными на момент публикации и обновляться при изменениях.",
          "Фотографии должны показывать реальный товар или услугу и принадлежать продавцу либо быть лицензированы.",
        ],
      },
      {
        h: "4. Применение правил",
        b: [
          "Жалобы на объявления рассматривает команда модерации. Мы можем отклонить, снять, архивировать или ограничить объявления и аккаунты.",
          "Повторные нарушения могут привести к постоянному удалению и потере доступа.",
        ],
      },
    ],
  },
  cookies: {
    sections: [
      {
        h: "1. Какие cookies мы используем",
        b: [
          "Сессионный cookie сохраняет вход. Он httpOnly, same-site и истекает по окончании сессии или при выходе.",
          "Cookie языка запоминает выбранный язык интерфейса.",
        ],
      },
      {
        h: "2. Аналитика",
        b: [
          "Просмотры объявлений и переходы измеряются агрегированными счётчиками и солёным дневным хешем, без рекламных трекеров и сквозного профилирования.",
          "Панель продавца показывает только агрегированную статистику; отдельные посетители не идентифицируются.",
        ],
      },
      {
        h: "3. Управление cookies",
        b: [
          "Вы можете блокировать или удалять cookies в настройках браузера. Блокировка сессионного cookie не даст войти.",
          "При блокировке cookie языка сайт по умолчанию откроется на грузинском.",
        ],
      },
    ],
  },
  advertising: {
    sections: [
      {
        h: "1. Рекламные размещения",
        b: [
          "Баннеры, продвигаемые объявления, карточки спонсоров и подборки на главной помечены как реклама или избранное размещение.",
          "Размещениями управляют администраторы; контент может быть снят, если не соответствует стандартам.",
        ],
      },
      {
        h: "2. Стандарты контента",
        b: [
          "Реклама должна быть явно атрибутирована, законна и соответствовать Правилам объявлений. Реклама запрещённых товаров не принимается.",
          "Цены, заявления и наличие в рекламе должны быть точными.",
        ],
      },
      {
        h: "3. Коммерческие условия",
        b: [
          "Платная реклама, подписки и реферальные комиссии требуют отдельного письменного соглашения и в этой конфигурации не активны.",
          "Приём платежей на платформе не включён без явной настройки оператором.",
        ],
      },
    ],
  },
};

const DOCS: Record<Locale, Record<LegalKey, LegalDoc>> = { en: EN, ka: KA, ru: RU };

export function getLegalDoc(locale: Locale, key: LegalKey): LegalDoc {
  return DOCS[locale]?.[key] ?? DOCS.ka[key];
}

export const LEGAL_UPDATED = UPDATED;
