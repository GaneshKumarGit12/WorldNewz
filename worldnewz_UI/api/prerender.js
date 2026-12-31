import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PAGE_METADATA = {
  'badge-quiz': {
    title: 'Badge Trivia Quiz – Challenge Your Knowledge & Earn Badges',
    description: 'Play the WorldNewzs daily trivia badge quiz! Test your knowledge across world news, sports, business, science, history, and tech to earn coins and unlock mastery badges.',
    keywords: 'trivia quiz, badge quiz, knowledge quiz, daily trivia, earn coins, WorldNewzs quiz, general knowledge',
    canonical: 'https://worldnewzs.in/badge-quiz',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'polls': {
    title: 'Opinion Polls – Vote & Explore Live Public Sentiment',
    description: 'Participate in WorldNewzs daily opinion polls. Cast your vote on sports, geopolitics, economy, and emerging technology, and view real-time voter statistics instantly.',
    keywords: 'opinion polls, public opinion, cast vote, voting polls, daily polls, community sentiment',
    canonical: 'https://worldnewzs.in/polls',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'politics': {
    title: 'Politics News – Global Geopolitics & Policy Updates',
    description: 'Stay updated with global politics, government policies, international diplomacy, election reports, and expert geopolitical analysis on WorldNewzs.',
    keywords: 'politics news, government policy, elections, geopolitical updates, world politics',
    canonical: 'https://worldnewzs.in/politics',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'technology': {
    title: 'Technology News – Artificial Intelligence, Gadgets & Silicon Innovations',
    description: 'Discover Silicon Valley breakthroughs, artificial intelligence developments, smartphone launches, cybersecurity updates, and software reviews on WorldNewzs.',
    keywords: 'tech news, AI advancements, gadget launches, software reviews, cybersecurity, silicon chips',
    canonical: 'https://worldnewzs.in/technology',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'business': {
    title: 'Business News – Financial Markets, Startups & Corporate Mergers',
    description: 'Latest financial news, stock market updates, startup funding, merger announcements, and macroeconomic trends on WorldNewzs.',
    keywords: 'business news, stock market, start-ups, economy, corporate mergers, venture capital',
    canonical: 'https://worldnewzs.in/business',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'science-health': {
    title: 'Science & Health News – Medical Discoveries, Space & Wellness',
    description: 'Stay informed with medical research breakthroughs, public health guidelines, space exploration missions, and climate discoveries on WorldNewzs.',
    keywords: 'science news, medical research, health tips, climate science, space exploration, clinical studies',
    canonical: 'https://worldnewzs.in/science-health',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'sports': {
    title: 'Sports News – Live Scores, Match Results & Tournament Updates',
    description: 'Get real-time sports results, cricket match scores, football league tables, player transfers, and global tournament rankings on WorldNewzs.',
    keywords: 'sports news, cricket scores, football transfer, tennis tournament, sports highlights',
    canonical: 'https://worldnewzs.in/sports',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'money': {
    title: 'Money & Personal Finance – Investment Strategies & Wealth Planning',
    description: 'Learn personal finance management, tax-saving tips, smart investment strategies, mutual funds, and wealth management advice on WorldNewzs.',
    keywords: 'personal finance, investment, tax-saving, wealth management, financial planning',
    canonical: 'https://worldnewzs.in/money',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'weather': {
    title: 'Weather Forecast – Local Meteorological Alerts & Temperature Indices',
    description: 'Check current weather forecasts, severe weather alerts, temperature indices, radar maps, and regional climate reports on WorldNewzs.',
    keywords: 'weather forecast, temperature, climate alerts, local weather, meteorology reports',
    canonical: 'https://worldnewzs.in/weather',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'shopping': {
    title: 'Shopping & Deals News – Best Cyber Monday, Black Friday & Daily Sales',
    description: 'Track the best Cyber Monday, Black Friday, and daily shopping deals, price drops, and honest buying guides verified daily on WorldNewzs.',
    keywords: 'shopping news, cyber monday deals, black friday deals, amazon deals, daily price drops, retail trends, consumer buying guides',
    canonical: 'https://worldnewzs.in/shopping',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'travel': {
    title: 'Travel Guides – Destinations, Flight Advisories & Itineraries',
    description: 'Explore top travel destinations, flight advisories, hotel guides, cultural insights, and budget travel advice on WorldNewzs.',
    keywords: 'travel guide, tourism, budget travel, destination itineraries, flight advisories',
    canonical: 'https://worldnewzs.in/travel',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'food': {
    title: 'Food & Dining – Gourmet Recipes, Kitchen Guides & Nutrition',
    description: 'Browse delicious culinary recipes, cooking techniques, kitchen hacks, dietary science, and honest restaurant reviews on WorldNewzs.',
    keywords: 'cooking recipes, restaurant reviews, food tips, gourmet dining, culinary guides',
    canonical: 'https://worldnewzs.in/food',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'entertainment': {
    title: 'Entertainment News – Cinema, Music Releases & Celebrity Buzz',
    description: 'Keep up with movie releases, celebrity interviews, music chart leaders, television broadcasts, and pop culture highlights on WorldNewzs.',
    keywords: 'entertainment news, movie reviews, celebrity gossip, music charts, television shows',
    canonical: 'https://worldnewzs.in/entertainment',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'services': {
    title: 'Online Services – Utilities, Digital Solutions & Public Tools',
    description: 'Access digital tools, essential utility directories, public services lookup, and productivity software reviews on WorldNewzs.',
    keywords: 'online services, utility lookup, digital tools, productivity platforms',
    canonical: 'https://worldnewzs.in/services',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'gaming': {
    title: 'Gaming News – Video Game Reviews, Esports & Console Updates',
    description: 'Get reviews of new PC, console, and mobile game releases, gaming walkthroughs, and esports tournament highlights on WorldNewzs.',
    keywords: 'gaming news, game reviews, esports, cheats, console releases, walkthroughs',
    canonical: 'https://worldnewzs.in/gaming',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'cartoons': {
    title: 'Cartoons & Comics – Daily Satire, Strips & Illustrations',
    description: 'Daily political cartoons, comic strips, editorial satire, animated features, and light-hearted illustrations on WorldNewzs.',
    keywords: 'comic strips, political cartoons, editorial satire, animations, comic art',
    canonical: 'https://worldnewzs.in/cartoons',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'stocks': {
    title: 'Stock Market Live – Real-Time Indices, Nifty, Sensex & Price Trackers',
    description: 'Live stock market indices updates, price movements, top gainers, losers, sector performance, and market analysis on WorldNewzs.',
    keywords: 'stock prices, live indices, nifty 50, sensex index, stock market tracker, equity news',
    canonical: 'https://worldnewzs.in/stocks',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'about': {
    title: 'About WorldNewzs – Editorial Mission, Standards & Team',
    description: 'Learn about WorldNewzs, our team, our mission, and our editorial guidelines for transparent, factual, and objective news curation.',
    keywords: 'about worldnewzs, news aggregator mission, editorial staff, journalism standards',
    canonical: 'https://worldnewzs.in/about',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'contact': {
    title: 'Contact Us – Get in Touch with WorldNewzs Editorial Desk',
    description: 'Contact the WorldNewzs team. Send us your feedback, report site issues, submit news tips, or explore media partnerships.',
    keywords: 'contact news aggregator, submit feedback, customer service, editorial contact',
    canonical: 'https://worldnewzs.in/contact',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'jobs': {
    title: 'Jobs Board – Explore Career Opportunities & Remote Roles',
    description: 'Explore the latest job listings, career openings, tech opportunities, and remote employment roles on WorldNewzs Jobs.',
    keywords: 'jobs, job search, career opportunities, employment, job openings, remote jobs, tech hiring',
    canonical: 'https://worldnewzs.in/jobs',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'jobs/post-job': {
    title: 'Post a Job – Hire Top Remote & Local Professionals',
    description: 'Submit your job postings to WorldNewzs Jobs board. Reach thousands of active job seekers, developers, designers, and marketers globally.',
    keywords: 'post a job, hire talent, job board posting, recruit remote workers, post jobs free',
    canonical: 'https://worldnewzs.in/jobs/post-job',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'privacy-policy': {
    title: 'Privacy Policy – Data Protection, Cookies & User Rights',
    description: 'WorldNewzs Privacy Policy outlines how we collect, use, and protect your personal information, cookies, and privacy rights under GDPR and CCPA.',
    keywords: 'privacy policy, cookies disclosure, user safety, GDPR compliance, CCPA rights',
    canonical: 'https://worldnewzs.in/privacy-policy',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'terms': {
    title: 'Terms & Conditions – User Agreement & Platform Rules',
    description: 'WorldNewzs Terms and Conditions outline user agreements, code of conduct, acceptable use, and terms of service.',
    keywords: 'terms of service, conditions of use, user agreement, legal policies',
    canonical: 'https://worldnewzs.in/terms',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'lifestyle': {
    title: 'Lifestyle News – Modern Living, Wellness & Fashion Culture',
    description: 'Explore curated articles on modern fashion, cultural shifts, mindful living, home design, and wellness trends on WorldNewzs.',
    keywords: 'lifestyle news, fashion trends, wellness, home design, culture, modern living',
    canonical: 'https://worldnewzs.in/lifestyle',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'education': {
    title: 'Education News – Academic Research, Universities & Career Guidance',
    description: 'Get the latest updates on academic programs, global learning tools, scholarship opportunities, and education policies on WorldNewzs.',
    keywords: 'education news, learning tools, career guidance, university news, academic studies',
    canonical: 'https://worldnewzs.in/education',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'opinion': {
    title: 'Opinion & Editorials – Diverse Perspectives on Global Affairs',
    description: 'Read thought-provoking viewpoints, editorial analysis, column pieces, and expert debates on pressing global events on WorldNewzs.',
    keywords: 'editorial news, opinions, expert analysis, viewpoint columns, political debate',
    canonical: 'https://worldnewzs.in/opinion',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'trending': {
    title: 'Trending News – Viral Stories, Pop Culture & Social Trends',
    description: 'Catch the pulse of the web with viral stories, social media highlights, popular memes, and internet culture updates on WorldNewzs.',
    keywords: 'trending news, viral stories, internet culture, popular trends, social media buzz',
    canonical: 'https://worldnewzs.in/trending',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'podcasts-videos': {
    title: 'Podcasts & Videos – Curated Audio & Visual News Reports',
    description: 'Stream our curated multimedia player featuring news podcasts, video explainers, expert interviews, and documentary clips on WorldNewzs.',
    keywords: 'news podcasts, video interviews, multimedia reports, video explainers, audio news',
    canonical: 'https://worldnewzs.in/podcasts-videos',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'local-news': {
    title: 'Local News – Regional Reporting, Civic Issues & City Events',
    description: 'Stay updated with regional politics, civic developments, municipal infrastructure, and community news on WorldNewzs Local.',
    keywords: 'local news, city reports, regional updates, municipal news, civic reporting',
    canonical: 'https://worldnewzs.in/local-news',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'movies': {
    title: 'Movies Database – Cinema Releases, Reviews & Box Office Ratings',
    description: 'Explore the Movies Database with trending cinema releases, critical film reviews, ratings, cast bios, and box office charts on WorldNewzs.',
    keywords: 'movies database, film reviews, movie ratings, box office trends, cinema releases',
    canonical: 'https://worldnewzs.in/movies',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'transportation': {
    title: 'Transportation – Route Planning, Cab Services & Transit Guides',
    description: 'Check transit configurations, cab listings, commute route timing, and transportation guides on WorldNewzs.',
    keywords: 'transportation routes, cab schedules, commute times, travel transit, public transit',
    canonical: 'https://worldnewzs.in/transportation',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'chatbot': {
    title: 'NewsBot AI Assistant – Real-Time News Search & Verification',
    description: 'Chat with our advanced AI news assistant on WorldNewzs. Ask questions, search verified archives, and get instant factual news summaries.',
    keywords: 'chatbot assistant, AI news bot, ask AI, news summaries, real-time news bot',
    canonical: 'https://worldnewzs.in/chatbot',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'amazon-products': {
    title: 'Best Amazon Deals & Flash Discounts Today – Save Up to 90% | WorldNewzs',
    description: 'Compare today’s verified Amazon deals, Cyber Monday & Black Friday price drops, tech discounts, and coupon savings. Updated daily by WorldNewzs.',
    keywords: 'amazon deals today, cyber monday deals, black friday deals, verified price drops, lightning deals, tech discounts, coupon deals, WorldNewzs deals hub',
    canonical: 'https://worldnewzs.in/amazon-products',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'disclaimer': {
    title: 'Disclaimer – Content Notice & Financial Disclaimers',
    description: 'WorldNewzs disclaimer covering news aggregation, third-party content, copyright attribution, financial notices, and informational terms.',
    keywords: 'disclaimer, editorial notice, terms of content, worldnewzs disclaimer, liability limits',
    canonical: 'https://worldnewzs.in/disclaimer',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'editorial-briefings': {
    title: 'Editorial Briefings – Investigative Journalism & Sector Analysis',
    description: 'Read expert editorial briefings and investigative deep-dive reports across global geopolitics, tech breakthroughs, finance, and health.',
    keywords: 'editorial briefings, in-depth journalism, news analysis, investigative reports',
    canonical: 'https://worldnewzs.in/editorial-briefings',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'editorial-guidelines': {
    title: 'Editorial Guidelines – Standards of Accuracy, Ethics & Transparency',
    description: 'Learn about WorldNewzs editorial guidelines, verification methodologies, journalistic ethics, correction policies, and source attribution.',
    keywords: 'editorial guidelines, journalistic ethics, fact-checking policy, news standards',
    canonical: 'https://worldnewzs.in/editorial-guidelines',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'trending-videos': {
    title: 'Trending Videos & Shorts – Curated Clips & Highlights',
    description: 'Watch viral trending video clips, breaking news shorts, insightful tech demonstrations, and sports highlights on WorldNewzs.',
    keywords: 'trending videos, news shorts, video highlights, viral clips, multimedia news',
    canonical: 'https://worldnewzs.in/trending-videos',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'play-games': {
    title: 'Play Games Online – Free Browser Games Arcade & Puzzles',
    description: 'Play interactive browser games online on WorldNewzs! Enjoy Retro Mario, Chess, Hit Goal, Snake Arena, and Daily Trivia Quizzes.',
    keywords: 'play games, free online games, browser games, retro games, chess, mario, arcade games',
    canonical: 'https://worldnewzs.in/play-games',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'polls-history': {
    title: 'Opinion Polls History – Public Sentiment Archive & Records',
    description: 'Review historical opinion polls and survey results. Track community consensus trends on politics, technology, economy, and sports over time.',
    keywords: 'polls history, past voting results, public sentiment archives, historical surveys',
    canonical: 'https://worldnewzs.in/polls-history',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'quiz-history': {
    title: 'Quiz History & Leaderboard – Trivia Scores & Rewards',
    description: 'View your trivia quiz attempt history, review past answers, check your earned coins, and inspect your global rank on the WorldNewzs leaderboard.',
    keywords: 'quiz history, trivia records, coin rewards, quiz score archive, leaderboard',
    canonical: 'https://worldnewzs.in/quiz-history',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website'
  },
  'search': {
    title: 'Search News – WorldNewzs Archives',
    description: 'Search breaking news, category briefings, and verified headlines across WorldNewzs.',
    keywords: 'search news, WorldNewzs search, news lookup',
    canonical: 'https://worldnewzs.in/search',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website',
    noIndex: true
  },
  'gsearch': {
    title: 'Web & News Search – WorldNewzs',
    description: 'Explore news and web results powered by WorldNewzs search.',
    keywords: 'web search, news search, WorldNewzs',
    canonical: 'https://worldnewzs.in/gsearch',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website',
    noIndex: true
  },
  'bookmarks': {
    title: 'Saved Bookmarks – WorldNewzs',
    description: 'Access your saved WorldNewzs articles and bookmarked briefings.',
    keywords: 'bookmarks, saved articles, WorldNewzs',
    canonical: 'https://worldnewzs.in/bookmarks',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website',
    noIndex: true
  },
  'comments': {
    title: 'Comment History – WorldNewzs',
    description: 'Review your community comments and reading discussions on WorldNewzs.',
    keywords: 'comments, community discussions, WorldNewzs',
    canonical: 'https://worldnewzs.in/comments',
    ogImage: 'https://worldnewzs.in/og-image.png',
    ogType: 'website',
    noIndex: true
  }
};

const CATEGORY_EDITORIAL = {
  technology: {
    heading: 'Technology, Artificial Intelligence & Silicon Coverage',
    intro: [
      'WorldNewzs Technology tracks rapid developments across artificial intelligence, semiconductor engineering, cloud infrastructure, consumer devices, and enterprise cybersecurity. Our technology desk synthesizes hardware benchmarks, software releases, open-source breakthroughs, and regulatory debates affecting builders and everyday users.',
      'From foundational model research and edge-computing chips to smartphone launches, data privacy laws, and startup product cycles, every briefing focuses on practical technical impact and verifiable primary disclosures.'
    ],
    topics: ['Artificial Intelligence & LLMs', 'Semiconductors & Edge Hardware', 'Cybersecurity & Data Privacy', 'Consumer Gadgets & Smartphones', 'Cloud Infrastructure & Developer Tools'],
    faqs: [
      { q: 'What technology topics does WorldNewzs cover?', a: 'We cover artificial intelligence, chips and hardware, cybersecurity advisories, mobile and PC releases, cloud software, and technology policy.' },
      { q: 'How are AI and software announcements verified?', a: 'Briefings cross-reference official engineering notes, developer documentation, benchmark reports, and established technology publications.' },
      { q: 'Where can I follow market impacts of major tech firms?', a: 'Pair our Technology feed with our Business and Stock Market Live dashboards for earnings reactions and equity movements.' }
    ]
  },
  business: {
    heading: 'Global Business, Markets & Corporate Strategy',
    intro: [
      'WorldNewzs Business delivers structured reporting on corporate earnings, mergers and acquisitions, venture capital funding, supply chain shifts, and global macroeconomic policy. We distill complex quarterly filings and central bank statements into concise briefings for founders, operators, and investors.',
      'Coverage spans listed technology conglomerates, energy utilities, retail giants, manufacturing hubs, and emerging-market growth sectors, highlighting how interest rates, tariffs, and labor trends reshape competitive landscapes.'
    ],
    topics: ['Corporate Earnings & Guidance', 'Mergers, Acquisitions & IPOs', 'Venture Capital & Startups', 'Central Banks & Trade Policy', 'Supply Chains & Industrial Trends'],
    faqs: [
      { q: 'Does WorldNewzs Business cover both US and Indian markets?', a: 'Yes, we track major US and global corporate developments alongside Indian equity benchmarks, FDI flows, and policy announcements.' },
      { q: 'How can I monitor live stock prices alongside business news?', a: 'Visit our Stock Market Live dashboard at /stocks for index snapshots across NYSE, NSE, and BSE.' },
      { q: 'Are business briefings financial advice?', a: 'No. All business and market coverage on WorldNewzs is strictly informational and editorial; consult a licensed advisor before making investment decisions.' }
    ]
  },
  politics: {
    heading: 'Politics, Governance & International Diplomacy',
    intro: [
      'WorldNewzs Politics provides balanced, non-partisan coverage of legislative debates, executive policy shifts, judicial rulings, elections, and multilateral diplomacy. Our desk separates verified policy text from campaign rhetoric to give readers clear factual timelines.',
      'We monitor domestic governance reforms, fiscal appropriations, trade agreements, security alliances, and regional flashpoints with attributed references to primary public records and established international wires.'
    ],
    topics: ['Elections & Campaign Updates', 'Legislation & Public Policy', 'International Diplomacy & Treaties', 'Judicial & Constitutional News', 'Defense & Geopolitical Security'],
    faqs: [
      { q: 'How does WorldNewzs maintain political neutrality?', a: 'We summarize verified public actions, legislative text, and attributed statements from multiple perspectives without endorsing partisan positions.' },
      { q: 'Where can readers share viewpoints on major policy questions?', a: 'Participate anonymously in our non-partisan Community Opinion Polls at /polls to see live reader sentiment.' },
      { q: 'What global regions receive regular coverage?', a: 'Our politics feed tracks developments across North America, Europe, India and South Asia, the Middle East, and the Indo-Pacific.' }
    ]
  },
  education: {
    heading: 'Education Policy, Higher Learning & Career Readiness',
    intro: [
      'WorldNewzs Education tracks university research, school curriculum reforms, competitive examination schedules, scholarship opportunities, and the rise of AI-assisted learning tools. We highlight shifts affecting students, educators, parents, and institutions globally.',
      'From STEM workforce initiatives and accreditation policy changes to online credentialing, vocational training, and campus innovation, our reporting connects academic trends directly to career outcomes.'
    ],
    topics: ['Universities & Global Rankings', 'Scholarships & Exam Updates', 'EdTech & AI in Classrooms', 'Curriculum & Education Policy', 'Skill Development & Career Pathways'],
    faqs: [
      { q: 'Who is the WorldNewzs Education section designed for?', a: 'It serves students, parents, teachers, researchers, and working professionals tracking academic policy, exams, and lifelong learning trends.' },
      { q: 'Does WorldNewzs cover remote career opportunities too?', a: 'Yes, explore verified technical, design, and analyst roles on our Jobs Board at /jobs.' },
      { q: 'Can students test their general knowledge daily?', a: 'Yes, try our free Daily Trivia Badge Quiz at /badge-quiz covering current events, science, history, and global affairs.' }
    ]
  },
  food: {
    heading: 'Food Culture, Culinary Guides, Nutrition & Dining News',
    intro: [
      'WorldNewzs Food explores culinary trends, evidence-based nutrition research, restaurant industry developments, home cooking techniques, and global agricultural supply news. We connect everyday dining choices with food science, sustainability, and regional culinary heritage.',
      'Readers can discover practical meal preparation tips, seasonal ingredient guides, kitchen equipment comparisons, and objective commentary on food labeling, safety recalls, and shifting consumer tastes.'
    ],
    topics: ['Culinary Trends & Restaurant News', 'Nutrition & Dietary Science', 'Home Cooking & Recipes', 'Food Safety & Sustainability', 'Global Ingredients & Hospitality'],
    faqs: [
      { q: 'Does WorldNewzs publish both food news and recipe guidance?', a: 'Yes, we combine hospitality and food-supply news with practical cooking techniques, seasonal guides, and dietary science briefings.' },
      { q: 'How are nutrition claims evaluated?', a: 'Health and dietary stories reference peer-reviewed research, public health guidance, and accredited nutrition sources whenever available.' },
      { q: 'Where can I find kitchen appliance and cookware deals?', a: 'Browse curated Home & Kitchen discounts in our Deals Hub at /amazon-products.' }
    ]
  },
  travel: {
    heading: 'Travel Guides, Aviation Updates & Destination Advisories',
    intro: [
      'WorldNewzs Travel covers international aviation updates, visa and entry requirement changes, destination guides, hospitality trends, and sustainable tourism initiatives. Our briefings help leisure and business travelers plan safer, smarter, and more cost-effective journeys.',
      'From regional rail expansions and airport infrastructure upgrades to budget itineraries, seasonal weather considerations, and cultural etiquette tips, every guide prioritizes practical, up-to-date travel logistics.'
    ],
    topics: ['Airlines & Airport Advisories', 'Visa & Entry Regulations', 'Destination Guides & Itineraries', 'Sustainable & Eco-Friendly Travel', 'Hospitality & Transit Infrastructure'],
    faqs: [
      { q: 'What practical details are included in WorldNewzs Travel coverage?', a: 'We cover airline routes, transit disruptions, visa rules, seasonal destination highlights, and safety advisories.' },
      { q: 'Can I check weather conditions before planning a trip?', a: 'Yes, use our Weather Forecast tool at /weather alongside route guides at /transportation.' },
      { q: 'How does WorldNewzs promote responsible tourism?', a: 'We spotlight low-impact destinations, public transit options, and community-owned hospitality operators.' }
    ]
  },
  gaming: {
    heading: 'Gaming News, Esports Tournaments & Interactive Arcade',
    intro: [
      'WorldNewzs Gaming reports on PC, console, and mobile game launches, studio acquisitions, patch notes, hardware performance, and international esports championships. Our coverage tracks both blockbuster releases and standout independent titles.',
      'Beyond industry news, readers can launch free browser-based arcade games directly on WorldNewzs, including Chess, Retro Mario, Hit Goal, and DVCubie2026 Snake Arena.'
    ],
    topics: ['PC & Console Game Releases', 'Esports & Championship Results', 'Gaming Hardware & GPUs', 'Indie Developers & Patch Guides', 'Free Browser Arcade Games'],
    faqs: [
      { q: 'Can I play free games directly on WorldNewzs?', a: 'Yes, visit /play-games to play browser games like Chess, Retro Mario, Hit Goal, and DVCubie2026 with zero downloads.' },
      { q: 'Which gaming platforms are covered?', a: 'We cover PlayStation, Xbox, Nintendo, PC/Steam, mobile gaming, cloud gaming services, and esports leagues.' },
      { q: 'Does Gaming coverage include hardware benchmarks?', a: 'Yes, we report on GPU launches, handheld consoles, display tech, and performance updates relevant to players.' }
    ]
  },
  trending: {
    heading: 'Trending Stories, Viral Moments & Real-Time Culture',
    intro: [
      'WorldNewzs Trending tracks the most discussed stories across technology, entertainment, sports, politics, and online culture in real time. Rather than amplifying unverified rumors, our desk surfaces why a topic is gaining momentum and separates confirmed facts from social media speculation.',
      'Check back throughout the day for concise snapshots of viral announcements, cultural milestones, breaking debates, and standout short-form video highlights.'
    ],
    topics: ['Breaking Viral Headlines', 'Pop Culture & Social Discourse', 'Tech & Creator Announcements', 'Sports Highlights & Reactions', 'Fact-Checked Rumor Clarifications'],
    faqs: [
      { q: 'How are stories selected for the Trending section?', a: 'Selection reflects cross-platform public interest, wire velocity, and verified editorial relevance rather than clickbait alone.' },
      { q: 'Where can I watch short-form trending news clips?', a: 'Explore curated video highlights and explainers on our Trending Videos page at /trending-videos.' },
      { q: 'How does WorldNewzs filter misinformation in viral topics?', a: 'We cross-check claims against primary announcements and multiple authoritative news outlets before featuring them.' }
    ]
  },
  services: {
    heading: 'Digital Services, Cloud Utilities & Productivity Platforms',
    intro: [
      'WorldNewzs Services tracks essential online platforms, SaaS tools, fintech utilities, digital public infrastructure, and enterprise service providers. We help individuals and small businesses compare reliability, security updates, pricing changes, and workflow integrations.',
      'From cloud storage and collaboration suites to digital payments, cybersecurity services, and public e-governance portals, our briefings focus on practical everyday usefulness.'
    ],
    topics: ['SaaS & Productivity Platforms', 'Digital Payments & Fintech', 'Cloud Hosting & Developer Services', 'Public Digital Infrastructure', 'Service Outages & Security Updates'],
    faqs: [
      { q: 'What kinds of services are covered in this section?', a: 'We highlight consumer digital utilities, cloud and SaaS software, payment networks, telecom services, and public online portals.' },
      { q: 'Does WorldNewzs track service outages or policy updates?', a: 'Yes, notable pricing revisions, privacy policy updates, and widespread platform outages are covered as they develop.' },
      { q: 'Where can I find curated software and consumer discounts?', a: 'Visit /amazon-products for verified product and tech accessory deals.' }
    ]
  },
  cartoons: {
    heading: 'Cartoons, Editorial Satire, Anime & Visual Storytelling',
    intro: [
      'WorldNewzs Cartoons celebrates animated storytelling across political editorial cartoons, classic comic strips, anime releases, manga adaptations, and major animation studio projects from Pixar, Disney, and independent creators worldwide.',
      'We follow festival premieres, streaming schedules, creator interviews, and the evolution of visual satire and 2D/3D animation craft in modern culture.'
    ],
    topics: ['Editorial Cartoons & Satire', 'Anime & Manga News', 'Animated Films & Series', 'Comic Books & Graphic Novels', 'Animation Studios & Creators'],
    faqs: [
      { q: 'Does this section cover anime and animated movies?', a: 'Yes, we track major anime seasons, manga news, animated feature films, comic book releases, and classic cartoons.' },
      { q: 'What is the role of editorial cartoons in journalism?', a: 'Editorial cartoons distill complex civic, economic, and cultural issues into accessible visual commentary and satire.' },
      { q: 'Where can I find broader cinema and TV news?', a: 'Explore our Entertainment section at /entertainment and our Movies Database at /movies.' }
    ]
  },
  'science-health': {
    heading: 'Science Discoveries, Medical Research & Public Health',
    intro: [
      'WorldNewzs Science & Health covers peer-reviewed medical breakthroughs, clinical trials, public health advisories, space exploration missions, physics discoveries, and climate science. Our goal is to translate dense research papers into accurate, accessible briefings without sensational hype.',
      'We distinguish preliminary laboratory findings from established clinical evidence so readers can understand real-world implications for wellness, medicine, energy, and the environment.'
    ],
    topics: ['Medical Research & Clinical Trials', 'Public Health & Preventive Care', 'Space Exploration & Astrophysics', 'Climate Science & Clean Energy', 'Materials, Physics & Biotech'],
    faqs: [
      { q: 'Is WorldNewzs Health coverage medical advice?', a: 'No. Health reporting is purely educational and summarizes published research; consult qualified healthcare professionals for medical decisions.' },
      { q: 'How are scientific studies contextualized?', a: 'We note study scope, publication source, and whether findings are early-stage research or replicated clinical consensus.' },
      { q: 'What space and climate topics are included?', a: 'Coverage spans orbital missions, telescope observations, extreme weather science, battery tech, and clean energy transitions.' }
    ]
  },
  sports: {
    heading: 'Global Sports Scores, Match Analysis & Transfers',
    intro: [
      'WorldNewzs Sports follows cricket, football, basketball, tennis, motorsport, and Olympic disciplines with tournament previews, post-match tactical takeaways, injury reports, and transfer market news.',
      'From league standings and player milestones to sports analytics and broadcast schedules, our sports desk brings concise updates for fans worldwide.'
    ],
    topics: ['Cricket Series & Match Analysis', 'Football Leagues & Transfers', 'Tennis Grand Slams & Rankings', 'Basketball, NFL & Motorsport', 'Sports Analytics & Tournaments'],
    faqs: [
      { q: 'Which sports are covered on WorldNewzs?', a: 'We cover cricket, international and club football, tennis, basketball, athletics, motorsport, and major multi-sport championships.' },
      { q: 'Does WorldNewzs feature sports analytics deep dives?', a: 'Yes, see our investigative briefings at /editorial-briefings for long-form analysis on how data shapes modern sports.' },
      { q: 'Can I read sports match reactions on mobile?', a: 'Yes, WorldNewzs is responsive across desktop, tablet, and mobile browsers.' }
    ]
  },
  money: {
    heading: 'Personal Finance, Investing & Economic Literacy',
    intro: [
      'WorldNewzs Money breaks down budgeting frameworks, savings vehicles, taxation rules, retirement planning, credit hygiene, inflation trends, and interest-rate policy into clear, actionable education.',
      'Whether managing early-career income, evaluating mutual funds and fixed-income instruments, or interpreting household inflation pressures, our focus is practical financial literacy grounded in verified macroeconomic data.'
    ],
    topics: ['Budgeting & Emergency Savings', 'Taxes & Policy Changes', 'Mutual Funds & Long-Term Investing', 'Interest Rates & Inflation', 'Credit & Debt Management'],
    faqs: [
      { q: 'What is the difference between Money and Stocks on WorldNewzs?', a: 'Money focuses on personal finance, taxes, savings, and macroeconomic impacts, while Stocks provides live index and ticker snapshots.' },
      { q: 'Does WorldNewzs sell financial advisory services?', a: 'No. All articles and market summaries are free educational resources.' },
      { q: 'How often are economic indicators updated?', a: 'We update coverage as central bank decisions, CPI prints, and fiscal policy announcements are released.' }
    ]
  },
  shopping: {
    heading: 'Verified Deals, Cyber Monday & Seasonal Sales Coverage',
    intro: [
      'WorldNewzs Shopping tracks genuine discounts across Cyber Monday, Black Friday, Cyber Week, festive sales, and daily lightning price drops. We verify list prices against live offers so shoppers separate real savings from inflated MRP.',
      'Pair our retail reporting and deal alerts with the WorldNewzs Deals Hub at /amazon-products for verified daily offers across electronics, smartwatches, audio, home essentials, fashion, and lifestyle categories.'
    ],
    topics: ['Cyber Monday & Black Friday Deals', 'Amazon Daily Lightning Offers', 'Tech, Audio & Smartwatch Price Drops', 'Seasonal & Year-End Sale Analysis', 'Price History & Deal Verification'],
    faqs: [
      { q: 'Where can I browse active Cyber Monday, Black Friday, and daily deals?', a: 'Visit our Deals Hub at /amazon-products for daily verified offers and real MRP-to-deal-price comparisons updated every day.' },
      { q: 'How does WorldNewzs distinguish editorial news from affiliate offers?', a: 'News articles and shopping guides are separated from clearly disclosed affiliate deal cards labeled with rel="sponsored".' },
      { q: 'What categories receive the most buying guides?', a: 'Electronics, laptops, smartwatches, audio, home and kitchen appliances, fashion, beauty, fitness gear, and daily essentials.' }
    ]
  },
  entertainment: {
    heading: 'Entertainment News, Cinema, Streaming & Music',
    intro: [
      'WorldNewzs Entertainment covers theatrical film releases, streaming premieres, television series, music charts, awards season, and creator culture. Our reporting tracks box office momentum alongside thoughtful critical previews.',
      'Combine entertainment headlines with our Movies Database at /movies to browse trending titles, ratings, synopses, and cast information.'
    ],
    topics: ['Film Releases & Box Office', 'Streaming & Television Series', 'Music Albums & Tours', 'Awards & Festivals', 'Celebrity & Creator Interviews'],
    faqs: [
      { q: 'Does WorldNewzs have a searchable movie directory?', a: 'Yes, visit /movies to explore trending releases, ratings, genres, and movie details.' },
      { q: 'Are animated films and anime covered too?', a: 'Yes, dedicated anime, manga, and cartoon news is available at /cartoons.' },
      { q: 'How frequently is entertainment coverage refreshed?', a: 'Entertainment headlines update continuously throughout the day as studio announcements and reviews arrive.' }
    ]
  },
  lifestyle: {
    heading: 'Modern Lifestyle, Wellness, Design & Culture',
    intro: [
      'WorldNewzs Lifestyle explores mindful living, home architecture, interior design, fashion shifts, workplace habits, and everyday wellness practices. Our stories blend practical inspiration with cultural context.',
      'We highlight balanced approaches to productivity, sustainable consumption, personal growth, and urban living across diverse global communities.'
    ],
    topics: ['Wellness & Work-Life Balance', 'Architecture & Interior Design', 'Fashion & Sustainable Style', 'Productivity & Habits', 'Contemporary Culture'],
    faqs: [
      { q: 'What distinguishes Lifestyle from Science & Health?', a: 'Lifestyle covers everyday culture, design, fashion, and habit guides, while Science & Health focuses on clinical research and medical news.' },
      { q: 'Does WorldNewzs cover travel and food as well?', a: 'Yes, explore dedicated sections for Travel at /travel and Food & Dining at /food.' },
      { q: 'Can readers bookmark favorite lifestyle features?', a: 'Yes, click the bookmark icon on any story to save it locally in your browser.' }
    ]
  },
  opinion: {
    heading: 'Opinion Columns, Editorial Analysis & Policy Debates',
    intro: [
      'WorldNewzs Opinion showcases reasoned viewpoints, analytical columns, and multi-perspective commentary on economics, technology governance, geopolitics, and modern society. Every column is labeled as commentary to remain clearly distinct from straight news reporting.',
      'We encourage thoughtful civic engagement by pairing editorial viewpoints with primary source references and community polling.'
    ],
    topics: ['Technology & AI Governance', 'Economic Policy Commentary', 'Global Affairs Perspectives', 'Workplace & Culture Essays', 'Long-Form Editorial Briefings'],
    faqs: [
      { q: 'How are Opinion columns separated from factual news?', a: 'Commentary pieces are categorized under Opinion or Editorial Briefings and clearly attributed as analytical perspectives.' },
      { q: 'Where can I read full-length investigative essays?', a: 'Visit /editorial-briefings for multi-source analytical deep dives.' },
      { q: 'Can readers pitch guest columns?', a: 'Yes, send guest editorial proposals to editorial@worldnewzs.in via our Contact page.' }
    ]
  },
  'local-news': {
    heading: 'Local & Regional News, Civic Updates & Infrastructure',
    intro: [
      'WorldNewzs Local News brings together regional civic reporting, municipal policy decisions, urban transit upgrades, weather alerts, and community milestones—with focused coverage of Hyderabad, Telangana, and major Indian metropolitan centers alongside notable US city news.',
      'Stay connected to hyper-local infrastructure, education boards, economic initiatives, and public service advisories that directly affect day-to-day life.'
    ],
    topics: ['Civic & Municipal Updates', 'Transit & Road Infrastructure', 'Regional Economy & Jobs', 'Local Weather & Alerts', 'Community Events & Culture'],
    faqs: [
      { q: 'Which regions receive primary local coverage?', a: 'Our local desk prioritizes Hyderabad, Telangana, and major Indian metros alongside broader civic stories.' },
      { q: 'Where can I check regional transit and commute routes?', a: 'Use our Transportation guide at /transportation and Weather dashboard at /weather.' },
      { q: 'How can readers submit local news tips?', a: 'Share verified tips or civic updates through our Contact Us page at /contact.' }
    ]
  },
  'podcasts-videos': {
    heading: 'Podcasts, Video Explainers & Multimedia Briefings',
    intro: [
      'WorldNewzs Podcasts & Videos aggregates audio discussions, investigative interviews, newsroom explainers, and short-form visual clips across technology, finance, sports, science, and world affairs.',
      'Prefer quick vertical highlights? Explore our curated short-form video feed at /trending-videos for rapid visual updates on top stories.'
    ],
    topics: ['Investigative Audio Podcasts', 'Video News Explainers', 'Expert & Founder Interviews', 'Tech & Product Demos', 'Short-Form Highlights'],
    faqs: [
      { q: 'Are podcasts and video clips free to watch?', a: 'Yes, all embedded multimedia players and briefings on WorldNewzs are free to access.' },
      { q: 'Where are short-form trending videos located?', a: 'Visit /trending-videos for curated short-form video news highlights.' },
      { q: 'Can I read transcripts or text briefings instead?', a: 'Yes, explore our text categories and Editorial Briefings at /editorial-briefings.' }
    ]
  }
};

function escapeHtml(unsafe) {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function replaceMeta(htmlStr, propertyAttr, attrValue, newValue) {
  const regex1 = new RegExp(
    `(<meta\\s+[^>]*(?:name|property)=["']${attrValue}["'][^>]*content=)["'].*?["']`,
    'i'
  );
  if (regex1.test(htmlStr)) {
    return htmlStr.replace(regex1, `$1"${escapeHtml(newValue)}"`);
  }
  
  const regex2 = new RegExp(
    `(<meta\\s+[^>]*content=)["'].*?["']([^>]*(?:name|property)=["']${attrValue}["'])`,
    'i'
  );
  if (regex2.test(htmlStr)) {
    return htmlStr.replace(regex2, `$1"${escapeHtml(newValue)}"$2`);
  }
  
  const metaTag = propertyAttr === 'property' 
    ? `<meta property="${attrValue}" content="${escapeHtml(newValue)}" />`
    : `<meta name="${attrValue}" content="${escapeHtml(newValue)}" />`;
  return htmlStr.replace('</head>', `${metaTag}\n</head>`);
}

export default async function handler(req, res) {
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; connect-src 'self' https: wss:; img-src * data: blob: android-webview-video-poster:; style-src 'self' 'unsafe-inline' https:; font-src 'self' data: https:; frame-src 'self' https:; object-src 'none'; media-src * data: blob:;");

  const { id, page, path: queryPath, jobSlug, authorSlug } = req.query;
  const normalizedPathPage = typeof queryPath === 'string'
    ? queryPath.replace(/^\/+|\/+$/g, '').split('?')[0]
    : '';

  // Load Built index.html template from Vercel's output
  const pathsToTry = [
    path.join(process.cwd(), 'dist', 'index.html'),
    path.join(process.cwd(), 'worldnewz_UI', 'dist', 'index.html'),
    path.join(process.cwd(), 'index.html'),
    path.join(__dirname, '..', 'dist', 'index.html'),
    path.join(__dirname, '..', 'worldnewz_UI', 'dist', 'index.html'),
    path.join(__dirname, 'dist', 'index.html'),
    path.join(__dirname, '..', 'index.html')
  ];

  let htmlTemplate = '';
  for (const p of pathsToTry) {
    try {
      if (fs.existsSync(p)) {
        htmlTemplate = fs.readFileSync(p, 'utf8');
        break;
      }
    } catch (err) {
      console.error(`Error reading index.html at ${p}:`, err);
    }
  }

  if (!htmlTemplate) {
    return res.status(500).send('Could not load base HTML template');
  }

  // Load fallback news database
  const fallbackNewsPaths = [
    path.join(process.cwd(), 'api', 'fallback_news.json'),
    path.join(process.cwd(), 'fallback_news.json'),
    path.join(__dirname, 'fallback_news.json'),
    path.join(__dirname, '..', 'api', 'fallback_news.json')
  ];
  let fallbackNews = [];
  for (const fp of fallbackNewsPaths) {
    try {
      if (fs.existsSync(fp)) {
        fallbackNews = JSON.parse(fs.readFileSync(fp, 'utf8'));
        break;
      }
    } catch (err) {
      // ignore
    }
  }

  let title = '';
  let description = '';
  let imageUrl = 'https://worldnewzs.in/og-image.png';
  let canonical = 'https://worldnewzs.in';
  let keywords = 'news, breaking news, latest headlines, WorldNewzs';
  let ogType = 'website';
  let robotsMeta = '';
  let httpStatus = 200;
  let cacheControl = 'public, max-age=900, stale-while-revalidate=43200';
  let articleJsonLd = null;
  let richFallbackBody = '';

  const activePage = page || normalizedPathPage || (!id && !jobSlug && !authorSlug ? 'home' : '');

  const fetchArticlesWithFallback = async (endpoint, categoryFilter) => {
    const fullUrl = `https://worldnewz.onrender.com/api${endpoint}`;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(fullUrl, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        const results = data.results || data.articles || [];
        if (Array.isArray(results) && results.length > 0) {
          return results;
        }
      }
    } catch (e) {
      // fallback
    }
    if (categoryFilter && categoryFilter !== 'home') {
      const filtered = fallbackNews.filter(a => 
        a.category === categoryFilter || 
        (categoryFilter === 'science-health' && (a.category === 'science' || a.category === 'health'))
      );
      if (filtered.length > 0) return filtered;
      return [];
    }
    return fallbackNews;
  };

  // Helper: Build Internal Link Hub
  const buildInternalLinkHub = () => {
    return `
      <section style="margin-top: 40px; padding: 25px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="font-size: 1.3rem; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 12px;">Explore WorldNewzs Categories & Utilities</h2>
        <p style="font-size: 0.95rem; color: #475569; margin-bottom: 16px;">
          Navigate through our diverse news pillars and interactive features:
        </p>
        <div style="display: flex; flex-wrap: wrap; gap: 10px;">
          <a href="/politics" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Politics</a>
          <a href="/technology" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Technology</a>
          <a href="/business" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Business</a>
          <a href="/science-health" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Science & Health</a>
          <a href="/sports" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Sports</a>
          <a href="/money" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Money</a>
          <a href="/weather" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Weather</a>
          <a href="/stocks" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Stocks</a>
          <a href="/badge-quiz" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Badge Quiz</a>
          <a href="/polls" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Polls</a>
          <a href="/jobs" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Jobs Board</a>
          <a href="/movies" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Movies</a>
          <a href="/transportation" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Transportation</a>
          <a href="/chatbot" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">AI Assistant</a>
          <a href="/amazon-products" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Deals & Shopping</a>
          <a href="/editorial-briefings" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Editorial Briefings</a>
          <a href="/play-games" style="padding: 6px 12px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; color: #0f172a; text-decoration: none; font-size: 0.9rem;">Play Games</a>
        </div>
      </section>
    `;
  };

  // Helper: Build FAQ Section
  const buildFaqSection = (faqs) => {
    if (!faqs || faqs.length === 0) return '';
    const items = faqs.map(faq => `
      <div style="margin-bottom: 20px; border-bottom: 1px solid #e2e8f0; padding-bottom: 16px;">
        <h3 style="font-size: 1.2rem; font-weight: 700; color: #0f172a; margin-bottom: 8px;">${escapeHtml(faq.q)}</h3>
        <p style="font-size: 0.98rem; line-height: 1.75; color: #334155; margin: 0;">${escapeHtml(faq.a)}</p>
      </div>
    `).join('');

    return `
      <section style="margin-top: 40px; padding-top: 25px; border-top: 2px solid #e2e8f0;">
        <h2 style="font-size: 1.55rem; font-weight: 800; color: #c83a15; margin-bottom: 20px;">Frequently Asked Questions (FAQs)</h2>
        ${items}
      </section>
    `;
  };

  // Helper: Format Slug matching backend SeoController.GenerateSlug
  const toArticleSlug = (str) => {
    if (!str) return 'article';
    const raw = String(str).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (raw.length <= 60) return raw || 'article';
    const sliced = raw.slice(0, 60);
    const lastDash = sliced.lastIndexOf('-');
    return (lastDash > 30 ? sliced.slice(0, lastDash) : sliced).replace(/^-+|-+$/g, '') || 'article';
  };

  // Helper: Format Rich Article List
  const renderArticleListHtml = (articles) => {
    let html = '';
    const itemsToRender = Array.isArray(articles) ? articles.slice(0, 8) : [];
    if (itemsToRender.length === 0) return '';
    itemsToRender.forEach(article => {
      const artTitle = article.title || article.headline || 'Verified News Report';
      const artDesc = article.description || article.summary || 'Detailed analytical coverage and real-time updates from verified international journalism desks.';
      const artSlug = article.id || toArticleSlug(artTitle);
      const pubDate = article.publishedAt ? new Date(article.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
      html += `
        <article style="margin-bottom: 28px; border-bottom: 1px dashed #cbd5e1; padding-bottom: 20px;">
          <h3 style="margin-top: 0; font-size: 1.32rem; font-weight: 700; line-height: 1.4;"><a href="/article/${artSlug}" style="color: #0f172a; text-decoration: none;">${escapeHtml(artTitle)}</a></h3>
          <p style="font-size: 0.85rem; color: #64748b; margin-bottom: 8px;">${pubDate ? `<strong>Published:</strong> ${escapeHtml(pubDate)} | ` : ''}<strong>Category:</strong> ${escapeHtml(article.category || 'News')} | <strong>Source:</strong> ${escapeHtml(typeof article.source === 'string' ? article.source : (article.source?.name || 'Verified Wire'))}</p>
          <p style="line-height: 1.75; color: #334155; font-size: 0.98rem;">${escapeHtml(artDesc)}</p>
          <p><a href="/article/${artSlug}" style="color: #c83a15; font-weight: 700; text-decoration: none; font-size: 0.95rem;">Read Comprehensive Report &rarr;</a></p>
        </article>
      `;
    });
    return html;
  };

  // Case A: Home Page
  if (activePage === 'home') {
    title = 'WorldNewzs – Your World, Your News | Breaking Headlines & AI Briefings';
    description = 'Stay updated with the latest breaking news in politics, business, technology, health, sports, and world affairs with real-time AI summaries and verified analysis on WorldNewzs.';
    canonical = 'https://worldnewzs.in';

    const articles = await fetchArticlesWithFallback('/news/discover', 'home');
    const articlesHtml = renderArticleListHtml(articles);

    const homeFaqs = [
      {
        q: "How does WorldNewzs aggregate and verify daily breaking news?",
        a: "WorldNewzs continuously monitors verified RSS feeds, news wire APIs, and authoritative international journalism platforms including BBC, Reuters, AP News, Bloomberg, and Nature. Our automated processing engine extracts factual summaries, filters sensationalism, cross-verifies multiple reporting sources, and synthesizes key takeaways."
      },
      {
        q: "What is the difference between Top News and More News on WorldNewzs?",
        a: "Top News highlights the most critical, market-moving, and impactful global developments of the day with high-level executive summaries. More News provides comprehensive, category-by-category analytical deep dives into Politics, Technology, Business, Science, Health, Sports, and Personal Finance."
      },
      {
        q: "How often is the news updated on WorldNewzs?",
        a: "Our news feeds update continuously throughout the day with real-time indexing. Daily AI synthesis briefings are generated and published every morning to provide comprehensive sector roundups."
      },
      {
        q: "Are the opinion polls and trivia badge quizzes free to access?",
        a: "Yes, all interactive reader utilities on WorldNewzs—including the daily General Knowledge Badge Quiz, Opinion Polls, Stock Trackers, and Arcade Games—are 100% free and open to all readers globally."
      }
    ];

    richFallbackBody = `
      <h1>Latest Breaking News, Top Stories & Global Intelligence</h1>
      <p style="font-size: 1.1rem; line-height: 1.8; color: #334155; margin-bottom: 25px;">
        Welcome to WorldNewzs, your premier destination for factual, real-time news aggregation and in-depth editorial intelligence. In an era of rapid informational shifts and dispersed reporting, our mission is to deliver clarity, objective verification, and structured analytical reporting across global governance, financial markets, emerging technology, science discoveries, and cultural movements.
      </p>

      <!-- AI Top News Executive Briefing -->
      <section style="background: #fff8f6; border-left: 4px solid #c83a15; padding: 22px; margin-bottom: 30px; border-radius: 4px;">
        <h2 style="font-size: 1.5rem; font-weight: 800; color: #c83a15; margin-top: 0;">Today's Top News AI Executive Briefing</h2>
        <p style="font-size: 1.05rem; line-height: 1.75; color: #1e293b; font-weight: 500;">
          Global equity indices demonstrated resilience today as major technology and energy leaders reported robust quarterly fundamentals. In international diplomacy, multilateral climate summits advanced new infrastructure frameworks, while breakthroughs in localized artificial intelligence models signal a decisive transition toward secure on-device processing.
        </p>
        <h3 style="font-size: 1.15rem; font-weight: 700; color: #0f172a; margin-top: 15px; margin-bottom: 8px;">Key Takeaways for Today:</h3>
        <ul style="margin-left: 20px; line-height: 1.7; color: #334155;">
          <li><strong>Economic Resilience:</strong> Central bank indicators point toward stabilizing inflation benchmarks, sparking optimism across equity and bond markets.</li>
          <li><strong>Technological Innovation:</strong> Researchers unveiled next-generation neural compression standards enabling complex reasoning models to execute locally on consumer smartphones without cloud latency.</li>
          <li><strong>Energy & Infrastructure:</strong> Historic legislative pacts commit substantial funding toward renewable grid modernization and cross-border clean transit networks.</li>
        </ul>
        <p style="font-size: 0.95rem; color: #64748b; margin-top: 12px; margin-bottom: 0;">
          <em>Context: Synthesized daily by WorldNewzs Editorial Intelligence Engine from verified primary wires.</em>
        </p>
      </section>

      <!-- AI More News Multi-Category Deep-Dive Hub -->
      <section style="margin-bottom: 35px;">
        <h2 style="font-size: 1.5rem; font-weight: 800; color: #0f172a; margin-bottom: 16px;">More News: Comprehensive Multi-Category Analysis</h2>
        <div style="display: grid; grid-template-columns: 1fr; gap: 20px;">
          <div style="background: #ffffff; border: 1px solid #e2e8f0; padding: 18px; border-radius: 6px;">
            <h3 style="color: #c83a15; margin-top: 0; font-size: 1.25rem;"><a href="/politics" style="color: #c83a15; text-decoration: none;">Politics & Geopolitics</a></h3>
            <p style="line-height: 1.7; color: #334155; margin-bottom: 0;">International diplomatic forums witnessed key agreements on cross-border data security and energy distribution networks. National parliamentary committees are reviewing comprehensive civil policy bills designed to modernize municipal voting mechanisms and bolster regional economic autonomy.</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; padding: 18px; border-radius: 6px;">
            <h3 style="color: #c83a15; margin-top: 0; font-size: 1.25rem;"><a href="/technology" style="color: #c83a15; text-decoration: none;">Technology & Artificial Intelligence</a></h3>
            <p style="line-height: 1.7; color: #334155; margin-bottom: 0;">Silicon hardware manufacturers unveiled novel 2-nanometer architecture roadmaps promising 30% greater energy efficiency for edge computing devices. Concurrently, open-source AI frameworks are introducing robust provenance cryptographic watermarking to safeguard digital integrity.</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; padding: 18px; border-radius: 6px;">
            <h3 style="color: #c83a15; margin-top: 0; font-size: 1.25rem;"><a href="/business" style="color: #c83a15; text-decoration: none;">Business & Global Markets</a></h3>
            <p style="line-height: 1.7; color: #334155; margin-bottom: 0;">Institutional investors expanded allocations into renewable utility infrastructure and advanced manufacturing funds. Corporate earnings across major logistics and supply chain operators showed stabilizing margins despite geopolitical freight adjustments.</p>
          </div>
          <div style="background: #ffffff; border: 1px solid #e2e8f0; padding: 18px; border-radius: 6px;">
            <h3 style="color: #c83a15; margin-top: 0; font-size: 1.25rem;"><a href="/science-health" style="color: #c83a15; text-decoration: none;">Science & Health Frontiers</a></h3>
            <p style="line-height: 1.7; color: #334155; margin-bottom: 0;">Longitudinal clinical trials reported significant cognitive longevity advantages associated with plant-forward Mediterranean dietary habits. In astrophysics, orbital space observatories recorded groundbreaking spectroscopic data from distant exoplanetary atmospheres.</p>
          </div>
        </div>
      </section>

      <!-- Latest Articles Grid -->
      <section style="margin-top: 30px;">
        <h2 style="font-size: 1.5rem; font-weight: 800; color: #0f172a; margin-bottom: 20px;">Curated Breaking Headlines & Stories</h2>
        ${articlesHtml}
      </section>

      ${buildFaqSection(homeFaqs)}
      ${buildInternalLinkHub()}
    `;
  }
  // Case B: Static, Interactive, and Category Pages
  else if (PAGE_METADATA[activePage]) {
    const meta = PAGE_METADATA[activePage];
    title = meta.title;
    description = meta.description;
    imageUrl = meta.ogImage || imageUrl;
    canonical = meta.canonical;
    keywords = meta.keywords || keywords;
    ogType = meta.ogType || ogType;
    if (meta.noIndex) {
      robotsMeta = 'noindex, follow';
    }

    let pageContent = '';

    // 1. Badge Quiz Page
    if (activePage === 'badge-quiz') {
      pageContent = `
        <h1>Daily General Knowledge & News Trivia Badge Quiz</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Challenge your intellect, test your factual awareness, and stay ahead of world events with the WorldNewzs Daily Badge Quiz! Our interactive trivia challenges span six core domains: global politics, technological breakthroughs, financial history, scientific discoveries, sports records, and world arts. Earn coins for accurate answers, maintain daily knowledge streaks, and unlock prestigious verifiable tier badges from Novice to Grandmaster.
        </p>
        
        <h2>How the Knowledge Badge Progression System Works</h2>
        <p style="line-height: 1.75; color: #334155;">
          Every completed trivia round evaluates your response accuracy and response speed to allocate score coins. As your cumulative knowledge score increases across consecutive challenges, you unlock verifiable tier badges:
        </p>
        <ul>
          <li><strong>Novice Scholar (Tier 1):</strong> Unlocked upon completing 5 daily trivia challenges. Confirms basic active news literacy across multiple categories.</li>
          <li><strong>Domain Specialist (Tier 2):</strong> Awarded for achieving an 85%+ accuracy rate in specific categories such as Silicon Technology, Macroeconomics, or Geopolitics.</li>
          <li><strong>Senior Fact-Finder (Tier 3):</strong> Earned by maintaining an unbroken 14-day daily quiz streak while ranking in the top 10% of monthly participant scores.</li>
          <li><strong>Grandmaster Analyst (Tier 4):</strong> The premier knowledge tier awarded exclusively to players ranking in the top 1% globally on our verified leaderboard.</li>
        </ul>

        <h2>The Cognitive Science of Daily Trivia Recall</h2>
        <p style="line-height: 1.75; color: #334155;">
          Neuroscience and pedagogical research demonstrate that active retrieval practice (testing yourself on newly acquired information) produces significantly higher long-term knowledge retention compared to passive reading. By participating in daily quizzes immediately after reviewing the news, readers convert ephemeral headlines into structured, permanent mental models of global current events.
        </p>

        <h2>Strategic Tips for Achieving Perfect Quiz Scores</h2>
        <p style="line-height: 1.75; color: #334155;">
          To maximize your coin earnings and leaderboard rank, make it a habit to read the WorldNewzs morning editorial briefings before starting the daily challenge. Pay close attention to dates, legislative names, economic percentages, and technological milestones mentioned across our pillar reporting.
        </p>

        <h2>Rules, Coin Multipliers & Fair Play Standards</h2>
        <p style="line-height: 1.75; color: #334155;">
          Each trivia question carries a base award of 10 coins. Answering within the first 5 seconds yields a 1.5x speed bonus. Sustaining a 7-day streak activates a 2x weekly bonus multiplier. To maintain community integrity, automated scripts and duplicate browser submissions are disqualified from global leaderboards.
        </p>

        ${buildFaqSection([
          { q: "How frequently is the WorldNewzs Badge Quiz refreshed with new questions?", a: "A fresh set of verified trivia questions covering breaking news and historical context is published every day at 00:00 UTC." },
          { q: "How are coin rewards, streaks, and leaderboard rankings calculated?", a: "Coins are calculated based on correct answers, with bonus multiplier points awarded for swift responses and consecutive daily streak milestones." },
          { q: "Can I review past quiz answers and detailed factual explanations?", a: "Yes, you can access your complete performance history, score breakdown, and answer explanations anytime on the Quiz History page." },
          { q: "Is registration mandatory to participate in the Badge Quiz?", a: "No, guests can play immediately. However, signing in enables permanent score synchronization, badge storage, and participation in the global community leaderboard." }
        ])}
      `;
    }
    // 2. Opinion Polls Page
    else if (activePage === 'polls') {
      pageContent = `
        <h1>Community Opinion Polls – Real-Time Public Sentiment</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Voice your perspective on today's most decisive questions with WorldNewzs Opinion Polls. From international monetary policy and artificial intelligence regulation to championship sports debates and civic governance, our non-partisan polling platform captures real-time global consensus.
        </p>

        <h2>Our Non-Partisan Polling Methodology & Neutrality Standards</h2>
        <p style="line-height: 1.75; color: #334155;">
          WorldNewzs is dedicated to maintaining absolute editorial neutrality in poll construction. Every survey question undergoes review to eliminate loaded adjectives, leading questions, and biased phrasing. Response options are balanced to represent diverse political, economic, and cultural viewpoints. Once you submit your vote, live aggregated percentage distributions and demographic trends are displayed instantly.
        </p>

        <h2>Why Real-Time Public Sentiment Analysis Matters</h2>
        <p style="line-height: 1.75; color: #334155;">
          In modern democratic societies and interconnected global markets, quantitative public sentiment indicators provide indispensable feedback on how technological disruptions and governmental policies resonate with citizens. Our historical poll archives serve as transparent, time-stamped records of public opinion across pivotal moments in history.
        </p>

        <h2>Data Integrity & Anti-Tampering Protections</h2>
        <p style="line-height: 1.75; color: #334155;">
          To prevent voting manipulation, sybil attacks, and automated bot spam, WorldNewzs employs multi-factor verification safeguards including rate limiting, session token validation, and IP anomaly detection while keeping individual voter identities 100% anonymous.
        </p>

        <h2>Historical Survey Archives & Civic Research</h2>
        <p style="line-height: 1.75; color: #334155;">
          Archived poll results provide researchers and civic analysts with valuable historical data reflecting public sentiment across major election cycles, monetary shifts, and global health initiatives. Explore our dedicated Polls History page to review long-term consensus trends.
        </p>

        ${buildFaqSection([
          { q: "Are WorldNewzs opinion polls anonymous and secure?", a: "Yes, all votes are strictly anonymous. We collect no personal tracking data, ensuring complete voter privacy while maintaining cryptographic vote integrity." },
          { q: "How long do active community polls remain open for voting?", a: "Daily pulse polls stay active for 48 hours, while major policy and economic surveys remain open for 7 days to ensure broad demographic reach." },
          { q: "Can historical poll trends and consensus data be cited for research?", a: "Yes, researchers, educators, and journalists may reference WorldNewzs poll results with attribution to worldnewzs.in." },
          { q: "How can readers propose new poll questions for the editorial desk?", a: "You can submit community poll suggestions directly through our Contact Us page for editorial review." }
        ])}
      `;
    }
    // 3. Stocks Market Page (Live NYSE quotes from /api/stocks)
    else if (activePage === 'stocks') {
      let liveStocks = [];
      let lastUpdated = '';
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        const sRes = await fetch('https://worldnewz.onrender.com/api/stocks?exchange=NYSE', { signal: controller.signal });
        clearTimeout(timeoutId);
        if (sRes.ok) {
          const sData = await sRes.json();
          if (Array.isArray(sData.stocks)) {
            liveStocks = sData.stocks.slice(0, 12);
          }
          lastUpdated = sData.lastUpdated || '';
        }
      } catch {
        // graceful fallback
      }

      const stocksTableHtml = liveStocks.length > 0 ? `
        <section style="margin-top: 24px; margin-bottom: 28px;">
          <h2 style="font-size: 1.4rem; font-weight: 700; color: #0f172a;">Live Market Snapshot (NYSE)${lastUpdated ? ` – Updated ${escapeHtml(lastUpdated)}` : ''}</h2>
          <table style="width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 0.95rem;">
            <thead>
              <tr style="border-bottom: 2px solid #cbd5e1; text-align: left;">
                <th style="padding: 8px;">Symbol</th>
                <th style="padding: 8px;">Company</th>
                <th style="padding: 8px;">Price</th>
                <th style="padding: 8px;">Change</th>
              </tr>
            </thead>
            <tbody>
              ${liveStocks.map(st => `
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 8px; font-weight: 700;">${escapeHtml(st.symbol)}</td>
                  <td style="padding: 8px;">${escapeHtml(st.name)}</td>
                  <td style="padding: 8px;">$${escapeHtml(Number(st.price || 0).toFixed(2))}</td>
                  <td style="padding: 8px; color: ${Number(st.changePercent || 0) >= 0 ? '#16a34a' : '#dc2626'};">${Number(st.changePercent || 0) >= 0 ? '+' : ''}${escapeHtml(Number(st.changePercent || 0).toFixed(2))}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </section>
      ` : '';

      pageContent = `
        <h1>Stock Market Live – Real-Time Indices, Sector Trackers & Market Analysis</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Track live global equity indices, benchmark market movers, sector heatmaps, top gainers, losers, and macroeconomic indicators on the WorldNewzs Stock Market Live dashboard. Whether monitoring the Nifty 50, BSE Sensex, NASDAQ, S&amp;P 500, or NYSE leaders, our market intelligence desk delivers verified data points and analytical commentary.
        </p>

        ${stocksTableHtml}

        <h2>Comprehensive Market Metrics We Monitor</h2>
        <ul>
          <li><strong>Benchmark Equity Indices:</strong> Real-time price tracking across Nifty 50, BSE Sensex, Dow Jones Industrial Average, S&P 500, NASDAQ Composite, and FTSE 100.</li>
          <li><strong>Sector Heatmaps:</strong> Comparative daily performance tracking across Banking & Financial Services, Information Technology, Energy, Healthcare, Automotive, and Consumer Goods.</li>
          <li><strong>Top Gainers & Losers:</strong> Continuous intraday ranking of leading market gainers and decliners categorized by trading volume and market capitalization.</li>
          <li><strong>Macroeconomic Data Points:</strong> Central bank interest rate decisions, CPI inflation figures, sovereign bond yield curves, and foreign institutional investor (FII/DII) fund flows.</li>
        </ul>

        <h2>Essential Investment Fundamentals for Retail Traders</h2>
        <p style="line-height: 1.75; color: #334155;">
          Long-term capital compounding relies on evaluating sound corporate balance sheets, Free Cash Flow (FCF) margins, return on equity (ROE), and disciplined asset allocation. By combining real-time data feeds with macroeconomic context, WorldNewzs equips readers with objective knowledge to navigate market volatility without emotional speculation.
        </p>

        <h2>Understanding Valuation Multiples in Volatile Markets</h2>
        <p style="line-height: 1.75; color: #334155;">
          Investors frequently analyze metrics like Price-to-Earnings (P/E), Enterprise Value to EBITDA (EV/EBITDA), and Debt-to-Equity ratios to assess whether equity sectors are trading at historical premiums or discounts. Our daily market commentary contextualizes these fundamental parameters within broader economic cycles.
        </p>

        <h2>Risk Disclosure & Financial Education Notice</h2>
        <p style="line-height: 1.75; color: #64748b; font-size: 0.95rem;">
          All stock prices, charts, and market summaries displayed on WorldNewzs are intended strictly for educational and informational purposes. WorldNewzs is not a registered financial advisory firm. Readers should consult a licensed financial advisor before executing investment transactions.
        </p>

        ${buildFaqSection([
          { q: "How frequently are stock market indices and equity prices updated?", a: "Market indicators and index charts update continuously during active trading hours with minimal network latency." },
          { q: "Does WorldNewzs provide paid stock tips or algorithmic trading advice?", a: "No, WorldNewzs does not offer stock recommendations, buy/sell tips, or paid investment advice. We provide objective financial news and data." },
          { q: "Where does WorldNewzs source its financial market data?", a: "Financial data is aggregated from verified exchange terminals, regulatory disclosures, and licensed economic data feeds." },
          { q: "Can I save customized stock watchlists on WorldNewzs?", a: "Yes, you can use our built-in Market Watchlist widget on the Discover page to monitor your preferred equities." }
        ])}
      `;
    }
    // 4. Jobs Board Page
    else if (activePage === 'jobs') {
      pageContent = `
        <h1>Jobs Board – Find Remote, Tech & Professional Career Opportunities</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Discover verified career openings, remote software roles, digital marketing positions, UI/UX design opportunities, and corporate executive vacancies on the WorldNewzs Jobs Board. Connect directly with hiring managers and forward-thinking enterprises offering remote, hybrid, and on-site employment worldwide.
        </p>

        <h2>Navigating the Modern Global Employment Landscape</h2>
        <p style="line-height: 1.75; color: #334155;">
          The global workforce has undergone a structural transformation toward distributed, remote-first, and asynchronous operations. High-growth technology firms, financial institutions, and creative agencies actively recruit candidates who demonstrate self-directed problem solving, strong asynchronous communication, and domain expertise. Our job curation system filters out low-quality listings to present verified, high-impact career paths.
        </p>

        <h2>Strategies for Crafting an Outstanding Job Application</h2>
        <ul>
          <li><strong>Quantify Your Achievements:</strong> Highlight measurable outcomes (e.g., 'reduced API latency by 45%', 'grew organic search traffic by 120%') rather than listing generic responsibilities.</li>
          <li><strong>Build a Public Proof of Work:</strong> Share live portfolio links, open-source GitHub contributions, design Figma case studies, or published research articles.</li>
          <li><strong>Tailor Your Value Proposition:</strong> Align your cover letter and experience with the specific pain points and technological stack of the hiring organization.</li>
        </ul>

        <h2>Mastering the Technical Interview Process</h2>
        <p style="line-height: 1.75; color: #334155;">
          Modern hiring evaluations place heavy emphasis on practical system design, live coding reviews, and cultural collaboration assessments. Candidates who prepare structured walkthroughs of past engineering architectural decisions consistently achieve higher placement rates.
        </p>

        <h2>Employer Posting & Talent Acquisition Solutions</h2>
        <p style="line-height: 1.75; color: #334155;">
          Recruiters and hiring managers can submit job listings directly through our Post a Job portal. Listings are syndicated across our reader network, reaching thousands of active developers, analysts, and creative professionals daily.
        </p>

        ${buildFaqSection([
          { q: "Is applying for jobs on WorldNewzs 100% free for candidates?", a: "Yes, candidates can search, review detailed job descriptions, and apply directly to employer portals with zero candidate fees." },
          { q: "How are job postings verified for legitimacy and safety?", a: "Our employment desk verifies employer domains, business registries, and career page authenticity to protect applicants from recruitment scams." },
          { q: "What industry sectors are represented on the WorldNewzs Jobs board?", a: "We feature positions across Full-Stack Engineering, Mobile Development, Cloud DevOps, Product Management, Digital Marketing, Data Science, and UI/UX Design." },
          { q: "How can companies post job openings on WorldNewzs?", a: "Employers can submit vacancies directly via the Post a Job page with instant listing options." }
        ])}
      `;
    }
    // 5. Amazon Products / Deals Page (Dynamic Live Top 12 Deals + Product JSON-LD)
    else if (activePage === 'amazon-products') {
      const apiBase = (process.env.API_BASE_URL || 'https://worldnewz.onrender.com/api').replace(/\/$/, '');
      let liveProducts = [];
      let totalDeals = 0;
      let maxDiscount = 0;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      try {
        const dealsRes = await fetch(`${apiBase}/amazonproducts?page=1&pageSize=12`, { signal: controller.signal });
        if (dealsRes.ok) {
          const payload = await dealsRes.json();
          if (Array.isArray(payload.products) && payload.products.length > 0) {
            liveProducts = payload.products.slice(0, 12);
          }
          totalDeals = Number(payload.catalogTotal || payload.totalResults || liveProducts.length);
          maxDiscount = Number(payload.maxDiscountByCategory?.All || 0);
        }
      } catch {
        // Graceful fallback to static metadata below
      } finally {
        clearTimeout(timeoutId);
      }

      if (maxDiscount <= 0 && liveProducts.length > 0) {
        for (const p of liveProducts) {
          if (p.originalPrice > p.price && p.price > 0) {
            const pct = Math.min(95, Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100));
            if (pct > maxDiscount) maxDiscount = pct;
          }
        }
      }

      const currentYear = new Date().getFullYear();
      const discountText = maxDiscount > 0 ? `Up to ${maxDiscount}% Off` : 'Daily Price Drops';
      const countText = totalDeals > 0 ? `${totalDeals.toLocaleString('en-IN')} Verified Deals` : 'Daily Verified Deals';
      title = `Amazon Deals (${currentYear}): ${discountText} — Updated Today | WorldNewzs`;
      description = `Shop ${countText} on Amazon India (${discountText}): Cyber Monday, Black Friday & flash tech discounts verified today. Compare real MRP savings on WorldNewzs.`;
      if (liveProducts[0]?.imageUrl && /^https?:\/\//i.test(liveProducts[0].imageUrl)) {
        imageUrl = liveProducts[0].imageUrl;
      }

      if (liveProducts.length > 0) {
        const validUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        articleJsonLd = {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": title,
          "description": description,
          "url": canonical,
          "publisher": {
            "@type": "Organization",
            "name": "WorldNewzs",
            "logo": {
              "@type": "ImageObject",
              "url": "https://worldnewzs.in/logo.svg"
            }
          },
          "mainEntity": {
            "@type": "ItemList",
            "name": "Amazon India Deals of the Day",
            "numberOfItems": liveProducts.length,
            "itemListElement": liveProducts.map((prod, idx) => ({
              "@type": "ListItem",
              "position": idx + 1,
              "item": {
                "@type": "Product",
                "name": prod.title,
                "description": prod.description || prod.title,
                "image": prod.imageUrl,
                "sku": prod.asin || undefined,
                "category": prod.category || "Shopping",
                "aggregateRating": prod.rating > 0 ? {
                  "@type": "AggregateRating",
                  "ratingValue": Number(Number(prod.rating).toFixed(1)),
                  "reviewCount": Math.max(1, Number(prod.reviewCount) || 100),
                  "bestRating": 5,
                  "worstRating": 1
                } : undefined,
                "offers": {
                  "@type": "Offer",
                  "priceCurrency": "INR",
                  "price": prod.price,
                  "priceValidUntil": validUntil,
                  "itemCondition": "https://schema.org/NewCondition",
                  "availability": "https://schema.org/InStock",
                  "seller": {
                    "@type": "Organization",
                    "name": "Amazon India"
                  },
                  "url": prod.productUrl
                }
              }
            }))
          }
        };
      }

      const liveDealsHtml = liveProducts.length > 0
        ? `
          <section style="margin-top: 24px; margin-bottom: 32px;">
            <h2 style="font-size: 1.45rem; font-weight: 800; color: #0f172a; margin-bottom: 16px;">Today's Top Verified Amazon India Deals (${escapeHtml(countText)})</h2>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px;">
              ${liveProducts.map((p) => {
                const disc = p.originalPrice > p.price && p.price > 0
                  ? Math.min(95, Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100))
                  : 0;
                return `
                  <article style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px;">
                    <a href="${escapeHtml(p.productUrl)}" rel="noopener noreferrer sponsored" style="color: #0f172a; text-decoration: none;">
                      <h3 style="font-size: 0.96rem; margin: 0 0 8px 0; line-height: 1.35;">${escapeHtml(p.title)}</h3>
                    </a>
                    <p style="margin: 0 0 6px 0; font-size: 1.05rem; font-weight: 800; color: #e02b20;">
                      &#8377;${escapeHtml(Number(p.price || 0).toLocaleString('en-IN'))}
                      ${disc > 0 ? `<span style="font-size: 0.82rem; color: #64748b; text-decoration: line-through; margin-left: 6px;">&#8377;${escapeHtml(Number(p.originalPrice).toLocaleString('en-IN'))}</span> <span style="font-size: 0.78rem; color: #16a34a;">(-${disc}%)</span>` : ''}
                    </p>
                    <p style="margin: 0; font-size: 0.82rem; color: #64748b;">Category: ${escapeHtml(p.category || 'Shopping')}</p>
                  </article>
                `;
              }).join('')}
            </div>
          </section>
        `
        : '';

      pageContent = `
        <h1>Amazon India Deals Hub – Verified Product Savings &amp; Buying Guides</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          ${escapeHtml(description)} Our shopping editorial team monitors Amazon India around the clock to highlight genuine price drops across electronics, home &amp; kitchen, fashion, beauty, sports, and daily essentials.
        </p>

        ${liveDealsHtml}

        <h2>Our Deal Verification &amp; Price Tracking Standards</h2>
        <p style="line-height: 1.75; color: #334155;">
          In an online retail environment frequently cluttered with artificial discounts and inflated list prices, WorldNewzs applies rigorous vetting standards before featuring any product deal:
        </p>
        <ul>
          <li><strong>Verified MRP Validation:</strong> Discount percentages are displayed strictly when authentic M.R.P. exceeds the live Amazon India offer price.</li>
          <li><strong>Customer Review Vetting:</strong> Products are evaluated for verified buyer ratings and substantiated customer feedback.</li>
          <li><strong>Manufacturer Warranty:</strong> We prioritize items backed by official brand warranties, Amazon Fulfilled shipping, and standard return policies.</li>
        </ul>

        <h2>Affiliate Advertising Transparency Disclosure</h2>
        <p style="line-height: 1.75; color: #64748b; font-size: 0.95rem;">
          WorldNewzs participates in the Amazon Services LLC Associates Program. When you click on verified product links and complete a purchase on Amazon India, we may earn a modest commission at no additional expense to you.
        </p>

        ${buildFaqSection([
          { q: "How frequently are product deals updated?", a: "Our deals desk updates active Amazon India deals daily at 12:00 AM IST, automatically removing expired or out-of-stock listings." },
          { q: "Do you track Cyber Monday, Black Friday, and festive sale deals?", a: "Yes — our Deals Hub spotlights verified Cyber Monday, Black Friday, Prime, year-end, and festive price drops across electronics, laptops, smartwatches, audio, and home essentials." },
          { q: "Are sponsored or affiliate links clearly disclosed?", a: "Yes, all affiliate links are clearly labeled with rel='sponsored' and FTC disclosures to ensure full editorial transparency." },
          { q: "How can readers report an expired deal or request a product check?", a: "Use the Amazon Deal Checker widget on the Deals Hub or contact our editorial desk via the Contact Us page." }
        ])}
      `;
    }
    // 6. About Us Page
    else if (activePage === 'about') {
      pageContent = `
        <h1>About WorldNewzs – Our Editorial Mission, Ethics & Technology</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          WorldNewzs is an independent digital news aggregation and analytical journalism platform established to bring clarity, factual integrity, and depth to modern global reporting. In a digital media ecosystem often characterized by sensationalism, partisan echo chambers, and algorithmic fragmentation, WorldNewzs curates and contextualizes breaking news from reputable global sources into objective, structured, and easily digestible briefings.
        </p>

        <h2>Our Core Journalistic Principles</h2>
        <ul>
          <li><strong>Factual Verification:</strong> We cross-reference multiple authoritative news wires (including BBC, Reuters, AP News, Bloomberg, and Nature) before publishing summaries.</li>
          <li><strong>Non-Partisan Neutrality:</strong> We present multiple perspectives on political, economic, and cultural developments, encouraging critical thinking and informed discourse.</li>
          <li><strong>Source Attribution:</strong> We strictly credit primary reporting organizations and provide clear external source links for transparency.</li>
          <li><strong>Reader Privacy:</strong> We uphold the highest standards of data security, cookie governance, and privacy compliance under GDPR and CCPA.</li>
        </ul>

        <h2>Our Technology Stack & AI Integration</h2>
        <p style="line-height: 1.75; color: #334155;">
          WorldNewzs leverages modern full-stack web engineering—including React, TypeScript, ASP.NET Core, PostgreSQL, and Google Gemini AI—to deliver real-time news updates, interactive trivia quizzes, community opinion polls, and sub-second page rendering across desktop and mobile devices.
        </p>

        <h2>Editorial Leadership & Governance</h2>
        <p style="line-height: 1.75; color: #334155;">
          Our newsroom desk consists of seasoned editors and software engineers dedicated to maintaining strict editorial standards. We operate free from external corporate influence, ensuring all syndicated analyses remain independent, transparent, and focused on public interest.
        </p>

        <h2>Commitment to Continuous Improvement</h2>
        <p style="line-height: 1.75; color: #334155;">
          We continuously update our curation algorithms and accessibility features to ensure seamless performance, high readability, and rapid delivery of factual journalism to readers worldwide.
        </p>

        ${buildFaqSection([
          { q: "Does WorldNewzs produce original reporting?", a: "WorldNewzs operates as an editorial curator and analytical synthesizer, aggregating verified reporting from authoritative international news organizations with original context and commentary." },
          { q: "Who owns and operates WorldNewzs?", a: "WorldNewzs is developed and operated by Ganesh CO., headquartered in Hyderabad, Telangana, India." },
          { q: "How can readers submit corrections or editorial feedback?", a: "You can submit correction notices or feedback directly to our editorial desk via email at editorial@worldnewzs.in or through our Contact Us page." }
        ])}
      `;
    }
    // 7. Privacy Policy Page
    else if (activePage === 'privacy-policy') {
      pageContent = `
        <h1>Privacy Policy – Data Protection, Cookies & User Rights</h1>
        <p style="font-size: 0.95rem; color: #64748b;"><strong>Last Updated: August 21, 2026</strong> | <strong>Effective Date: August 21, 2026</strong></p>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          At WorldNewzs (accessible at https://worldnewzs.in), one of our highest priorities is the privacy of our visitors. This Privacy Policy document outlines the types of information collected and recorded by WorldNewzs and how we utilize, protect, and process that data in compliance with the General Data Protection Regulation (GDPR) and the California Consumer Privacy Act (CCPA).
        </p>

        <h2>1. Information We Collect</h2>
        <p style="line-height: 1.75; color: #334155;">
          We collect personal information that you voluntarily provide to us when subscribing to our email newsletter, submitting feedback through our contact forms, participating in community polls, or creating user bookmarks. This information may include your name, email address, and user preferences.
        </p>

        <h2>2. How We Use Your Information</h2>
        <p style="line-height: 1.75; color: #334155;">
          We use the information we collect to operate and maintain our website, deliver daily news summaries, provide interactive quiz and poll functionality, detect and prevent fraud, and analyze aggregate visitor traffic to enhance website performance and user experience.
        </p>

        <h2>3. Google AdSense & Third-Party Cookies</h2>
        <p style="line-height: 1.75; color: #334155;">
          WorldNewzs partners with third-party advertising vendors, including Google AdSense (Publisher ID: ca-pub-7547748414764075). Google uses cookies (such as the DoubleClick cookie) to serve relevant advertisements to users based on their visits to WorldNewzs and other sites across the Internet. You can opt out of personalized advertising at any time by visiting Google Ads Settings or aboutads.info.
        </p>

        <h2>4. Your Data Protection Rights Under GDPR & CCPA</h2>
        <p style="line-height: 1.75; color: #334155;">
          Under applicable data protection laws, you possess the right to request access to your personal data, request correction of inaccurate information, request erasure of your data, and object to data processing. WorldNewzs does not sell personal user information to third parties.
        </p>

        <h2>5. Data Retention & Security Safeguards</h2>
        <p style="line-height: 1.75; color: #334155;">
          We retain personal data only for as long as necessary to fulfill the purposes outlined in this Privacy Policy. We implement industry-standard encryption protocols (HTTPS/TLS) and server-level access controls to safeguard your data against unauthorized access or disclosure.
        </p>

        ${buildFaqSection([
          { q: "Does WorldNewzs sell user data to third-party data brokers?", a: "No, WorldNewzs never sells, rents, or trades personal user data to third-party advertisers or brokers." },
          { q: "How can I manage or withdraw my cookie consent preferences?", a: "You can adjust your cookie settings at any time using our on-site Cookie Consent banner or through your browser preferences." },
          { q: "How do I request deletion of my newsletter subscription data?", a: "You can click the 'Unsubscribe' link at the bottom of any newsletter email or contact us at privacy@worldnewzs.in." }
        ])}
      `;
    }
    // 8. Contact Us Page
    else if (activePage === 'contact') {
      pageContent = `
        <h1>Contact Us – Get in Touch with WorldNewzs Editorial Desk</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          We welcome your inquiries, news tips, feedback, and partnership proposals. Whether you are reporting a technical issue, requesting an editorial correction, or exploring media collaborations, our dedicated desk is ready to assist you.
        </p>

        <h2>Direct Contact Information</h2>
        <ul>
          <li><strong>General Editorial Desk:</strong> editorial@worldnewzs.in</li>
          <li><strong>Direct Publisher Support:</strong> ganeshkumard56@gmail.com</li>
          <li><strong>Office Location:</strong> WorldNewzs Headquarters, Ganesh CO., Hyderabad, Telangana, India</li>
          <li><strong>Support Hours:</strong> Monday – Friday: 9:00 AM – 6:00 PM (IST) | Saturday: 10:00 AM – 2:00 PM (IST)</li>
        </ul>

        <h2>Submitting News Tips & Editorial Corrections</h2>
        <p style="line-height: 1.75; color: #334155;">
          If you have identified a factual inaccuracy in one of our syndicated summaries or wish to submit a confidential news tip, please include the URL of the article, a description of the requested correction, and supporting documentation or authoritative source links. Our fact-checking team reviews all correction requests within 24 to 48 business hours.
        </p>

        <h2>Media Partnerships & Advertising Inquiries</h2>
        <p style="line-height: 1.75; color: #334155;">
          Organizations seeking editorial collaboration, content syndication, or verified brand sponsorship opportunities can reach our partnerships desk at partnerships@worldnewzs.in.
        </p>

        <h2>Technical Support & Bug Reporting</h2>
        <p style="line-height: 1.75; color: #334155;">
          For assistance regarding account access, interactive trivia leaderboard tracking, or reporting broken links, our technical engineering team responds promptly to help resolve site accessibility concerns.
        </p>

        ${buildFaqSection([
          { q: "What is the typical response turnaround time for contact inquiries?", a: "We aim to review and respond to all email inquiries within 24 to 48 business hours." },
          { q: "Can I submit guest editorial columns or opinion articles?", a: "Yes, guest column pitches can be sent to editorial@worldnewzs.in with the subject line 'Guest Editorial Submission'." },
          { q: "How do I report technical bugs or website rendering issues?", a: "Please include your browser type, device OS, and a screenshot of the issue when emailing support." }
        ])}
      `;
    }
    // 9. Disclaimer Page
    else if (activePage === 'disclaimer') {
      pageContent = `
        <h1>Disclaimer – Editorial Notice, Attribution &amp; Liability Limits</h1>
        <p style="font-size: 0.95rem; color: #64748b;"><strong>Last Updated: July 14, 2026</strong> | <strong>Effective Date: July 14, 2026</strong></p>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          WorldNewzs is an independent online news analysis and opinion platform. We analyze multiple authoritative news sources to provide original editorial summaries, analytical columns, and contextual briefings rather than simple republishing of wire reports.
        </p>
        <h2>1. Editorial Summaries &amp; Curation Process</h2>
        <p style="line-height: 1.75; color: #334155;">
          Our editorial staff regularly cross-references and evaluates reports across global outlets to write original commentary, explainers, and editorials. Insights, opinions, or forecasts published on WorldNewzs represent the analysis of WorldNewzs editors and contributors.
        </p>
        <h2>2. Accuracy &amp; Reference Content</h2>
        <p style="line-height: 1.75; color: #334155;">
          While we strive to maintain high standards of analytical accuracy, the news environment changes rapidly. WorldNewzs references third-party primary news wires and published statements and makes no representations or warranties regarding the completeness, accuracy, or availability of linked third-party reports. Any reliance placed on reference material is at your own discretion.
        </p>
        <h2>3. External Outbound Links &amp; Attribution</h2>
        <p style="line-height: 1.75; color: #334155;">
          We link to external authoritative outlets (such as BBC, Reuters, and Associated Press) to credit primary reporting and allow readers to inspect source material. WorldNewzs does not own, control, or endorse the privacy practices or content hosted on external domains.
        </p>
        <h2>4. Advertising Policy &amp; Content Separation</h2>
        <p style="line-height: 1.75; color: #334155;">
          WorldNewzs displays advertising via Google AdSense and clearly labeled affiliate product deals to fund independent editorial operations. All advertising and sponsored elements are visually separated from editorial news blocks.
        </p>
        <h2>5. Financial, Health &amp; Intellectual Property Notices</h2>
        <p style="line-height: 1.75; color: #334155;">
          Financial market summaries and health-science briefings are provided strictly for informational and educational purposes and do not constitute licensed financial or medical advice. Original commentaries, layouts, and custom graphics belong to WorldNewzs; third-party trademarks remain the property of their respective owners under descriptive fair use.
        </p>
        <h2>6. Contact Details</h2>
        <p style="line-height: 1.75; color: #334155;">
          Questions regarding this Disclaimer or our curation process can be sent to ganeshkumard56@gmail.com or through our <a href="/contact" style="color: #c83a15;">Contact Us</a> page.
        </p>
        ${buildFaqSection([
          { q: "Does WorldNewzs provide licensed financial or medical advice?", a: "No. Market dashboards, personal finance guides, and health briefings are strictly informational and educational." },
          { q: "How does WorldNewzs handle third-party news attribution?", a: "Primary sources are credited directly with outbound reference links so readers can verify original reporting." },
          { q: "How can I request a correction to an article summary?", a: "Email editorial@worldnewzs.in or use the Contact Us page with the article URL and supporting primary source documentation." }
        ])}
      `;
    }
    // 10. Editorial Briefings Page
    else if (activePage === 'editorial-briefings') {
      pageContent = `
        <h1>Editorial Briefings – Original Analysis &amp; Multi-Source Research</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Original long-form analysis and expert commentary on the stories that shape global markets, technology, sports, climate, and public policy. Each WorldNewzs Editorial Briefing synthesizes findings from 50+ credible primary sources into concise takeaways and deep-dive research.
        </p>
        <article style="margin-bottom: 24px; border-left: 4px solid #e91e63; padding: 14px 18px; background: #f8fafc;">
          <h2 style="margin-top: 0; font-size: 1.35rem;">Global Economic Resilience: What May's Market Data Reveals</h2>
          <p style="font-size: 0.85rem; color: #64748b;">May 30, 2026 | Money | By Editorial Desk</p>
          <p style="line-height: 1.75; color: #334155;">Examines the widening divergence between developed economies (0.8–1.2% GDP growth) and emerging markets (4–7%), enterprise AI software expansion, and why G7 central banks are maintaining cautious data-dependent interest rate policies.</p>
        </article>
        <article style="margin-bottom: 24px; border-left: 4px solid #f44336; padding: 14px 18px; background: #f8fafc;">
          <h2 style="margin-top: 0; font-size: 1.35rem;">Sports Analytics Revolution: How Data Changed the Game</h2>
          <p style="font-size: 0.85rem; color: #64748b;">May 28, 2026 | Sports | By Sports Analysis Team</p>
          <p style="line-height: 1.75; color: #334155;">Investigates how 50+ professional sports organizations deploy AI scouting, biomechanical injury prediction, and real-time computer vision tracking—plus the governance challenges surrounding athlete biometric data.</p>
        </article>
        <article style="margin-bottom: 24px; border-left: 4px solid #ff9800; padding: 14px 18px; background: #f8fafc;">
          <h2 style="margin-top: 0; font-size: 1.35rem;">Technology's Productivity Paradox: Why Workers Feel Busier Despite AI</h2>
          <p style="font-size: 0.85rem; color: #64748b;">May 27, 2026 | Money | By Technology &amp; Society Correspondent</p>
          <p style="line-height: 1.75; color: #334155;">Synthesizes surveys from 180+ companies showing how context-switching across 9–12 daily tools, expanding scope expectations, and workplace monitoring offset automation gains and drive higher cognitive load.</p>
        </article>
        <article style="margin-bottom: 24px; border-left: 4px solid #0ea5e9; padding: 14px 18px; background: #f8fafc;">
          <h2 style="margin-top: 0; font-size: 1.35rem;">Global Food Security Crisis: Behind the Headlines of Rising Prices</h2>
          <p style="font-size: 0.85rem; color: #64748b;">May 26, 2026 | Food | By Agriculture &amp; Development Correspondent</p>
          <p style="line-height: 1.75; color: #334155;">Explores permanent climate shifts affecting crop yields, supply chain fragmentation, and why smallholder farmers producing 80% of developing-world food receive less than 1% of agricultural innovation investment.</p>
        </article>
        <article style="margin-bottom: 24px; border-left: 4px solid #16a34a; padding: 14px 18px; background: #f8fafc;">
          <h2 style="margin-top: 0; font-size: 1.35rem;">Climate Action in 2026: Corporate Commitments vs. Reality</h2>
          <p style="font-size: 0.85rem; color: #64748b;">May 25, 2026 | Discover | By Sustainability Correspondent</p>
          <p style="line-height: 1.75; color: #334155;">Audits 200+ corporate climate pledges, contrasting strong Scope 1 and 2 progress (65% on track) against persistent Scope 3 supply-chain decarbonization barriers and expanding mandatory carbon pricing regimes.</p>
        </article>
        <article style="margin-bottom: 24px; border-left: 4px solid #7c3aed; padding: 14px 18px; background: #f8fafc;">
          <h2 style="margin-top: 0; font-size: 1.35rem;">The AI Regulation Patchwork: Why Global Coordination Is Failing</h2>
          <p style="font-size: 0.85rem; color: #64748b;">May 24, 2026 | Money | By Technology Policy Correspondent</p>
          <p style="line-height: 1.75; color: #334155;">Compares diverging AI governance models across the EU, US, China, and India, analyzing compliance conflicts, open-source regulatory arbitrage, and the exclusion of developing nations from standards-setting bodies.</p>
        </article>
        ${buildFaqSection([
          { q: "How are WorldNewzs Editorial Briefings produced?", a: "Each briefing synthesizes public data, research publications, regulatory filings, and attributed reporting from 50+ credible sources." },
          { q: "Where can I read WorldNewzs verification standards?", a: "Review our full fact-checking and attribution principles on the Editorial Guidelines page at /editorial-guidelines." },
          { q: "Are briefings free to read?", a: "Yes, every briefing and full analysis dossier on WorldNewzs is free with no paywall." }
        ])}
      `;
    }
    // 11. Editorial Guidelines Page
    else if (activePage === 'editorial-guidelines') {
      pageContent = `
        <h1>Editorial Guidelines – Standards of Accuracy, Ethics &amp; Transparency</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          WorldNewzs adheres to rigorous journalistic standards covering factual verification, source attribution, non-partisan framing, corrections transparency, and commercial independence.
        </p>
        <h2>Verification &amp; Multi-Source Cross-Checking</h2>
        <p style="line-height: 1.75; color: #334155;">Every news briefing is cross-checked against multiple established international wires, primary public records, or peer-reviewed research publications before syndication.</p>
        <h2>Clear Separation of News, Opinion &amp; Commerce</h2>
        <p style="line-height: 1.75; color: #334155;">Opinion columns and analytical briefings are explicitly labeled, and advertising or affiliate shopping content is visually isolated from editorial reporting.</p>
        <h2>Corrections &amp; Accountability</h2>
        <p style="line-height: 1.75; color: #334155;">When a factual error is identified, our editorial desk promptly investigates, updates the affected record, and welcomes reader feedback via <a href="/contact" style="color: #c83a15;">Contact Us</a> or editorial@worldnewzs.in.</p>
      `;
    }
    // 12. Terms & Conditions Page
    else if (activePage === 'terms') {
      pageContent = `
        <h1>Terms &amp; Conditions – User Agreement &amp; Platform Rules</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          By accessing WorldNewzs (https://worldnewzs.in), you agree to abide by these Terms and Conditions governing acceptable use, intellectual property, interactive features, third-party links, and liability limitations.
        </p>
        <h2>1. Acceptable Use</h2>
        <p style="line-height: 1.75; color: #334155;">Users may browse news briefings, participate in community polls and quizzes, and use reader utilities for lawful personal or educational purposes. Automated abuse, vote manipulation, and unauthorized scraping are prohibited.</p>
        <h2>2. Intellectual Property</h2>
        <p style="line-height: 1.75; color: #334155;">Original editorial text, visual layouts, code, and interactive games on WorldNewzs are protected under applicable copyright laws. Referenced headlines and external links remain the property of their respective publishers.</p>
        <h2>3. External Links &amp; Service Availability</h2>
        <p style="line-height: 1.75; color: #334155;">WorldNewzs provides links to external news organizations and commercial partners without controlling their content or uptime. Features are provided on an "as-is" basis and may be updated periodically.</p>
      `;
    }
    // 13. Polls History & Leaderboard Page
    else if (activePage === 'polls-history') {
      pageContent = `
        <h1>Opinion Polls History &amp; Community Leaderboard</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Explore archived WorldNewzs community opinion polls, historical public sentiment distributions, and top contributor standings across politics, technology, business, sports, and global culture.
        </p>
        <h2>Track Public Sentiment Trends Over Time</h2>
        <p style="line-height: 1.75; color: #334155;">
          Every completed poll is archived with aggregated vote totals and participation timestamps, allowing readers and researchers to review how community perspectives evolved during major news cycles, elections, and technological shifts.
        </p>
        <h2>Community Leaderboard &amp; Participation Rewards</h2>
        <p style="line-height: 1.75; color: #334155;">
          Switch between the Leaderboard tab and the full Submissions History table to inspect historical voting records, filter by keyword, or track civic engagement streaks. Ready to vote on today's active questions? Visit <a href="/polls" style="color: #c83a15; font-weight: 700;">Community Opinion Polls &rarr;</a>
        </p>
        ${buildFaqSection([
          { q: "Are individual voter identities exposed in Polls History?", a: "No. Historical poll aggregates and public leaderboards preserve privacy and never disclose sensitive personal contact details." },
          { q: "Can I search past poll topics?", a: "Yes, use the interactive search box on the Polls History page to filter archived questions and results." },
          { q: "How often is the polls archive updated?", a: "Results update automatically as readers cast votes and active polls conclude." }
        ])}
      `;
    }
    // 14. Quiz History & Leaderboard Page
    else if (activePage === 'quiz-history') {
      pageContent = `
        <h1>Quiz History &amp; Leaderboard – Trivia Scores &amp; Mastery Badges</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Review your completed WorldNewzs Daily Trivia Badge Quiz attempts, inspect past answers, track earned coin rewards, and compare rankings on the global community leaderboard.
        </p>
        <h2>Monitor Progress Across News Categories</h2>
        <p style="line-height: 1.75; color: #334155;">
          Consistent recall practice helps turn daily headlines into durable general knowledge across science, world affairs, technology, history, business, and sports. Launch a new challenge anytime on our <a href="/badge-quiz" style="color: #c83a15; font-weight: 700;">Daily Badge Quiz &rarr;</a>
        </p>
      `;
    }
    // 15. Interactive Utility Pages (avoid generic category boilerplate)
    else if (activePage === 'play-games') {
      pageContent = `
        <h1>Play Games Online – Free Browser Arcade on WorldNewzs</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Take a break from the news cycle with free, instant-play browser games on WorldNewzs. Challenge friends and climb global leaderboards in DVCubie2026 Snake Arena, Chess, Retro Mario, and Hit Goal—no downloads or installations required.
        </p>
        <ul>
          <li><a href="/games/dvcubie2026" style="color: #c83a15; font-weight: 700;">DVCubie2026 Cube-Merging Snake Arena</a> – High-speed arcade merging with global scoreboards and completed-time rankings.</li>
          <li><a href="/games/chess" style="color: #c83a15; font-weight: 700;">Chess</a> – Classic strategy gameplay directly in your browser.</li>
          <li><a href="/games/mario" style="color: #c83a15; font-weight: 700;">Retro Mario</a> – Nostalgic side-scrolling platforming action.</li>
          <li><a href="/games/hit-goal" style="color: #c83a15; font-weight: 700;">Hit Goal</a> – Fast-paced soccer target challenge.</li>
        </ul>
      `;
    }
    else if (activePage === 'trending-videos') {
      pageContent = `
        <h1>Trending Videos &amp; Shorts – Curated Visual News Highlights</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Watch curated short-form news clips, breaking event highlights, technology demonstrations, sports moments, and science explainers selected by the WorldNewzs editorial desk.
        </p>
        <p style="line-height: 1.75; color: #334155;">Prefer long-form interviews and audio discussions? Explore our <a href="/podcasts-videos" style="color: #c83a15;">Podcasts &amp; Videos</a> hub.</p>
      `;
    }
    else if (activePage === 'chatbot') {
      pageContent = `
        <h1>NewsBot AI Assistant – Real-Time News Lookup &amp; Briefings</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Ask questions about breaking headlines, summarize multi-category news topics, and discover relevant WorldNewzs briefings using our interactive AI News Assistant.
        </p>
      `;
    }
    else if (activePage === 'transportation') {
      pageContent = `
        <h1>Transportation &amp; Transit Guide – Route Planning &amp; Commute Info</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Explore regional commute routes, cab service directories, transit timings, and travel connectivity guides on WorldNewzs Transportation. Pair route planning with live conditions on our <a href="/weather" style="color: #c83a15;">Weather Forecast</a> page.
        </p>
      `;
    }
    else if (activePage === 'weather') {
      pageContent = `
        <h1>Weather Forecast – Local Temperatures, Radar &amp; Climate Alerts</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Check current temperatures, humidity, wind speeds, hourly forecasts, and regional weather alerts across major cities worldwide on WorldNewzs Weather.
        </p>
      `;
    }
    else if (activePage === 'movies') {
      pageContent = `
        <h1>Movies Database – Trending Releases, Ratings &amp; Film Info</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155;">
          Browse trending cinema releases, audience ratings, cast profiles, genres, and release schedules in the WorldNewzs Movies Database. For box office headlines and celebrity news, visit <a href="/entertainment" style="color: #c83a15;">Entertainment News</a>.
        </p>
      `;
    }
    else if (activePage === 'search' || activePage === 'gsearch' || activePage === 'bookmarks' || activePage === 'comments') {
      pageContent = `
        <h1>${escapeHtml(title)}</h1>
        <p style="font-size: 1.05rem; line-height: 1.75; color: #334155;">${escapeHtml(description)}</p>
        <p><a href="/" style="color: #c83a15; font-weight: 700;">&larr; Browse Top News &amp; Categories</a></p>
      `;
    }
    // 16. All News Category Pages (with unique editorial copy per category)
    else {
      const endpointMap = {
        'science-health': '/news/science-health',
        'sports': '/news/sports',
        'business': '/news/business',
        'technology': '/news/technology',
        'politics': '/news/politics',
        'money': '/news/money',
        'shopping': '/news/shopping',
        'travel': '/news/travel',
        'food': '/news/food',
        'entertainment': '/news/entertainment',
        'gaming': '/news/gaming',
        'lifestyle': '/news/lifestyle',
        'education': '/news/education',
        'opinion': '/news/opinion',
        'trending': '/news/trending',
        'podcasts-videos': '/news/podcasts-videos',
        'local-news': '/news/local-news',
        'services': '/news/services',
        'cartoons': '/news/cartoons'
      };

      const endpoint = endpointMap[activePage] || `/news/search?category=${encodeURIComponent(activePage)}`;
      const articles = await fetchArticlesWithFallback(endpoint, activePage);
      const articlesHtml = renderArticleListHtml(articles);
      const editorial = CATEGORY_EDITORIAL[activePage];
      const displayCategory = activePage.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

      const overviewHtml = editorial ? `
        <section style="background: #f8fafc; border-left: 4px solid #c83a15; padding: 22px; margin-bottom: 30px; border-radius: 4px;">
          <h2 style="font-size: 1.4rem; font-weight: 700; color: #0f172a; margin-top: 0;">${escapeHtml(editorial.heading)}</h2>
          ${editorial.intro.map(para => `<p style="line-height: 1.75; color: #334155;">${escapeHtml(para)}</p>`).join('\n')}
          <h3 style="font-size: 1.1rem; font-weight: 700; color: #0f172a; margin-top: 16px; margin-bottom: 8px;">Core Coverage Areas</h3>
          <ul style="margin: 0; padding-left: 20px; line-height: 1.7; color: #334155;">
            ${editorial.topics.map(t => `<li>${escapeHtml(t)}</li>`).join('\n')}
          </ul>
        </section>
      ` : '';

      const categoryFaqs = editorial ? editorial.faqs : [
        {
          q: `What does WorldNewzs cover in ${displayCategory}?`,
          a: `We provide verified headlines, concise summaries, and context across ${displayCategory} from authoritative international sources.`
        },
        {
          q: `How frequently is ${displayCategory} updated?`,
          a: `Coverage refreshes continuously as verified dispatches become available throughout the day.`
        }
      ];

      pageContent = `
        <h1>${escapeHtml(title)}</h1>
        <p style="font-size: 1.1rem; line-height: 1.8; color: #334155; margin-bottom: 25px;">
          ${escapeHtml(description)}
        </p>

        ${overviewHtml}

        ${articlesHtml ? `
        <section style="margin-top: 25px;">
          <h2 style="font-size: 1.5rem; font-weight: 800; color: #0f172a; margin-bottom: 18px;">Latest ${escapeHtml(displayCategory)} Stories &amp; Briefings</h2>
          ${articlesHtml}
        </section>
        ` : ''}

        ${buildFaqSection(categoryFaqs)}
      `;
    }

    richFallbackBody = `
      ${pageContent}
      ${buildInternalLinkHub()}
    `;
  }
  // Case C: Job Details
  else if (jobSlug) {
    const safeJobSlug = String(jobSlug).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 100) || 'opening';
    title = `Job Opening: ${safeJobSlug.replace(/-/g, ' ')} | WorldNewzs Jobs`;
    description = `Explore job requirements, company background, and application details for ${safeJobSlug.replace(/-/g, ' ')} on WorldNewzs Jobs.`;
    canonical = `https://worldnewzs.in/jobs/detail/${safeJobSlug}`;
    
    richFallbackBody = `
      <article>
        <h1>Job Opening: ${escapeHtml(safeJobSlug.replace(/-/g, ' '))}</h1>
        <p style="color: #64748b;">Verified Career Opportunity | WorldNewzs Jobs Board</p>
        <p style="line-height: 1.75; color: #334155;">
          This position has been verified by the WorldNewzs employment desk. Review the qualifications, compensation guidelines, and application links below to submit your resume directly to the hiring organization.
        </p>
        <div style="margin-top: 25px; padding: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;">
          <p><strong>Status:</strong> Active & Accepting Applications</p>
          <p><a href="/jobs" style="color: #c83a15; font-weight: bold; text-decoration: none;">&larr; Back to all job openings</a></p>
        </div>
      </article>
      ${buildInternalLinkHub()}
    `;
  }
  // Case D: Author Profile
  else if (authorSlug) {
    const safeAuthorSlug = String(authorSlug).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80) || 'editorial-desk';
    const authorName = safeAuthorSlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    title = `${authorName} – Author Profile & Editorial Dossiers | WorldNewzs`;
    description = `Read verified reporting, investigative journalism dossiers, and editorial analysis by ${authorName} on WorldNewzs.`;
    canonical = `https://worldnewzs.in/author/${safeAuthorSlug}`;
    ogType = 'profile';

    richFallbackBody = `
      <article>
        <h1>${escapeHtml(authorName)}</h1>
        <p style="color: #64748b;">Verified Contributing Journalist | WorldNewzs Editorial Desk</p>
        <p style="line-height: 1.75; color: #334155;">
          ${escapeHtml(authorName)} is a verified investigative writer and analyst contributing to WorldNewzs. Explore their recent articles, verified briefings, and category dossiers below.
        </p>
        <div style="margin-top: 25px; padding: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;">
          <p><a href="/about" style="color: #c83a15; font-weight: bold; text-decoration: none;">&larr; Learn more about the WorldNewzs Editorial Team</a></p>
        </div>
      </article>
      ${buildInternalLinkHub()}
    `;
  }
  // Case E: Single Article — DB-first indexed Slug lookup (fast, zero API quota), then live search fallback
  else if (id) {
    const safeId = String(id).replace(/[^a-zA-Z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 100);
    const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'that', 'this', 'has', 'have', 'its', 'are', 'was', 'were', 'but', 'not', 'how', 'why', 'what', 'who', 'all', 'new', 'can', 'will', 'over', 'after', 'more', 'than', 'you', 'your', 'our', 'about', 'out', 'now']);
    const words = safeId.toLowerCase().split('-').filter(w => w.length > 2 && !stopWords.has(w));
    let article = fallbackNews.find(a => a.id === safeId || toArticleSlug(a.title || a.headline) === safeId) || null;
    let backendRespondedOk = false;
    let articleExpired = false;

    // 1. Primary path: Fast indexed DB lookup via GET /api/news/article/{slug} (0 external News API calls!)
    if (!article && safeId) {
      try {
        const dbController = new AbortController();
        const dbTimeout = setTimeout(() => dbController.abort(), 2500);
        const dbRes = await fetch(
          `https://worldnewz.onrender.com/api/news/article/${encodeURIComponent(safeId)}`,
          { signal: dbController.signal }
        );
        clearTimeout(dbTimeout);
        if (dbRes.ok) {
          backendRespondedOk = true;
          article = await dbRes.json();
        } else if (dbRes.status === 410) {
          backendRespondedOk = true;
          articleExpired = true;
        }
      } catch {
        // Fall through cleanly to search fallback
      }
    }

    // 2. Fallback path: Live news search (for brand-new articles not yet slug-backfilled)
    if (!article && !articleExpired && safeId) {
      try {
        const query = words.slice(0, 8).join(' ') || safeId.replace(/-/g, ' ');
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        const searchRes = await fetch(
          `https://worldnewz.onrender.com/api/news/search?query=${encodeURIComponent(query)}&pageSize=10`,
          { signal: controller.signal }
        );
        clearTimeout(timeoutId);
        if (searchRes.ok) {
          backendRespondedOk = true;
          const data = await searchRes.json();
          const list = Array.isArray(data.results) ? data.results : (Array.isArray(data.articles) ? data.articles : []);
          const exactMatch = list.find(a => toArticleSlug(a.title || a.headline || '') === safeId);
          if (exactMatch) {
            article = exactMatch;
          } else if (words.length > 0) {
            const minRequired = Math.max(Math.min(3, words.length), Math.ceil(words.length * 0.6));
            let best = null;
            let bestHits = 0;
            for (const a of list) {
              const titleTokens = new Set(
                String(a.title || a.headline || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
              );
              const hits = words.filter(w => titleTokens.has(w)).length;
              if (hits >= minRequired && hits > bestHits) {
                best = a;
                bestHits = hits;
              }
            }
            article = best;
          }
        }
      } catch (e) {
        // timeout/network error falls through cleanly
      }
    }

    if (article) {
      const rawTitle = String(article.headline || article.title || '').trim();
      const rawDesc = String(article.summary || article.description || '').replace(/\s+/g, ' ').trim();
      const catLower = String(article.category || '').toLowerCase();
      const isDealArticle =
        catLower === 'shopping' ||
        /\b(cyber monday|black friday|cyber week|prime day|price drop|best deals|garmin sale|holiday sale|lightning deal|amazon deals?)\b/i.test(`${rawTitle} ${rawDesc}`);

      const curYear = String(new Date().getFullYear());
      const hasYear = /\b20\d{2}\b/.test(rawTitle);

      // Keep titles crisp and high-CTR for shopping/deal articles without rewriting factual news headlines
      title =
        isDealArticle && !hasYear && rawTitle.length > 0 && rawTitle.length <= 50
          ? `${rawTitle} (${curYear} Deals)`
          : rawTitle;

      // Ensure deal/shopping articles emit a complete, click-worthy 145-160 char meta description
      if (isDealArticle) {
        const baseDesc = rawDesc.length >= 60 ? rawDesc : `Compare verified discounts and live price drops for ${rawTitle}.`;
        const suffix = rawDesc.toLowerCase().includes('worldnewzs') ? '' : ` Updated for ${curYear} — see real price drops on WorldNewzs.`;
        const combined = `${baseDesc}${suffix}`.replace(/\s+/g, ' ').trim();
        description = combined.length > 160 ? `${combined.slice(0, 157).replace(/\s+\S*$/, '')}...` : combined;
      } else {
        description = rawDesc;
      }

      imageUrl = article.urlToImage || article.imageUrl || imageUrl;
      canonical = `https://worldnewzs.in/article/${safeId}`;
      ogType = 'article';

      const dealsCtaHtml = isDealArticle
        ? `<div style="margin-top: 24px; padding: 16px 20px; background: #eff6ff; border-left: 4px solid #2563eb; border-radius: 6px;">
            <strong>Looking for Live Verified Discounts?</strong> Compare today’s active Cyber Monday, Black Friday &amp; daily price drops with real MRP savings in the
            <a href="/amazon-products" style="color: #2563eb; font-weight: 700; text-decoration: none;">WorldNewzs Deals Hub &rarr;</a>
          </div>`
        : '';

      articleJsonLd = {
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        "headline": title,
        "description": description,
        "image": [imageUrl],
        "datePublished": article.publishedAt || new Date().toISOString(),
        "dateModified": article.publishedAt || new Date().toISOString(),
        "url": canonical,
        "mainEntityOfPage": { "@type": "WebPage", "@id": canonical },
        "articleSection": article.category || 'News',
        "inLanguage": "en-US",
        "publisher": {
          "@type": "NewsMediaOrganization",
          "name": "WorldNewzs",
          "url": "https://worldnewzs.in",
          "logo": {
            "@type": "ImageObject",
            "url": "https://worldnewzs.in/logo-publisher.png",
            "width": 512,
            "height": 512
          }
        }
      };

      richFallbackBody = `
        <article>
          <h1 style="font-size: 2.2rem; margin-bottom: 10px; line-height: 1.3;">${escapeHtml(title)}</h1>
          <p style="font-size: 0.9rem; color: #64748b; margin-bottom: 20px;">
            <strong>By ${escapeHtml(article.author || 'Editorial Desk')}</strong> | Published on: ${escapeHtml(article.publishedAt || new Date().toISOString().split('T')[0])} | Category: <a href="/${escapeHtml(article.category || 'news')}" style="color: #c83a15;">${escapeHtml(article.category || 'News')}</a>
          </p>
          <img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(title)}" style="max-width: 100%; height: auto; border-radius: 8px; margin-bottom: 25px;" />
          <div style="font-size: 1.1rem; line-height: 1.8; color: #222; text-align: justify;">
            <p>${escapeHtml(description)}</p>
            <p>As developments surrounding this report continue to unfold, industry experts emphasize the importance of monitoring long-term policy adjustments and market reactions. WorldNewzs remains dedicated to delivering verified, transparent, and timely analysis to help our readers stay ahead of breaking global events.</p>
            ${dealsCtaHtml}
          </div>
        </article>
        ${buildInternalLinkHub()}
      `;
    } else {
      // If a retired seasonal or product deal article rotated out of the live feed,
      // permanently redirect it to the active Deals Hub so ranking equity & shoppers go to live offers instead of a 404.
      const isExpiredDealSlug = /\b(cyber-monday|black-friday|cyber-week|prime-day|boxing-day-sale|amazon-deals?|deals-202\d|\d+-off)\b|best-[a-z0-9-]+-deals\b/i.test(safeId);
      if (backendRespondedOk && isExpiredDealSlug) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader('Location', 'https://worldnewzs.in/amazon-products');
        return res.status(301).end();
      }

      const readableTitle = safeId.split('-').filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || 'Article';
      title = `${readableTitle} | WorldNewzs`;
      description = 'Explore verified breaking news, latest updates, and analytical reporting across global categories on WorldNewzs.';
      canonical = `https://worldnewzs.in/article/${safeId}`;
      robotsMeta = 'noindex, follow';
      if (articleExpired) {
        // Explicitly retired after Day 90 retention window -> HTTP 410 Gone (faster clean removal from Google)
        httpStatus = 410;
        cacheControl = 'public, max-age=86400';
      } else if (backendRespondedOk) {
        // Backend explicitly confirmed no matching article exists -> return HTTP 404 to prevent soft-404 / GSC crawl waste
        httpStatus = 404;
        cacheControl = 'public, max-age=300';
      } else {
        // Transient timeout or upstream error -> keep short cache so next request retries cleanly
        cacheControl = 'public, max-age=60';
      }
      richFallbackBody = `
        <article>
          <h1>${escapeHtml(readableTitle)}</h1>
          <p style="line-height: 1.75; color: #334155;">This story may have been archived or moved. Browse our latest verified coverage across all sections below.</p>
          <p><a href="/" style="color: #c83a15; font-weight: bold; text-decoration: none;">&larr; Return to WorldNewzs Top News</a></p>
        </article>
        ${buildInternalLinkHub()}
      `;
    }
  }

  if (!title) {
    title = 'WorldNewzs – Your World, Your News';
  }

  let html = htmlTemplate;

  // 1. Update Title tag (Fixed regex to match <title data-rh="true"> and all attributes)
  html = html.replace(/<title[^>]*>.*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);

  // 2. Update Meta Description, Keywords & optional Robots override
  html = replaceMeta(html, 'name', 'description', description);
  html = replaceMeta(html, 'name', 'keywords', keywords);
  if (robotsMeta) {
    html = replaceMeta(html, 'name', 'robots', robotsMeta);
  }

  // 3. Update Canonical link
  const canonicalRegex = /<link\s+[^>]*rel=["']canonical["'][^>]*href=["'].*?["']/i;
  if (canonicalRegex.test(html)) {
    html = html.replace(canonicalRegex, `<link rel="canonical" href="${escapeHtml(canonical)}"`);
  } else {
    html = html.replace('</head>', `<link rel="canonical" href="${escapeHtml(canonical)}" />\n</head>`);
  }

  // 4. Update Open Graph Meta Tags
  html = replaceMeta(html, 'property', 'og:title', title);
  html = replaceMeta(html, 'property', 'og:description', description);
  html = replaceMeta(html, 'property', 'og:image', imageUrl);
  html = replaceMeta(html, 'property', 'og:url', canonical);
  html = replaceMeta(html, 'property', 'og:type', ogType);

  // 5. Update Twitter Cards
  html = replaceMeta(html, 'name', 'twitter:title', title);
  html = replaceMeta(html, 'name', 'twitter:description', description);
  html = replaceMeta(html, 'name', 'twitter:image', imageUrl);

  // 6. Inject Schema if present (escape '<' and use callback replacer to prevent script breakout or '$' substitution)
  if (articleJsonLd) {
    const safeJsonLd = JSON.stringify(articleJsonLd).replace(/</g, '\\u003c');
    html = html.replace('</head>', () => `<script type="application/ld+json">${safeJsonLd}</script>\n</head>`);
  }

  // 7. Inject Rich Fallback Body using explicit HTML markers (with legacy regex fallback)
  if (richFallbackBody) {
    const markerRegex = /<!--\s*WN_FALLBACK_START\s*-->[\s\S]*?<!--\s*WN_FALLBACK_END\s*-->/i;
    const replacement = () =>
      `<!-- WN_FALLBACK_START -->\n<div id="semantic-fallback-container" style="padding: 24px; max-width: 900px; margin: 0 auto; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">\n${richFallbackBody}\n</div>\n<!-- WN_FALLBACK_END -->`;
    if (markerRegex.test(html)) {
      html = html.replace(markerRegex, replacement);
    } else {
      const fallbackContainerRegex = /<div id="semantic-fallback-container"[\s\S]*?<\/div>\s*<\/div>/i;
      if (fallbackContainerRegex.test(html)) {
        html = html.replace(
          fallbackContainerRegex,
          () => `<div id="semantic-fallback-container" style="padding: 24px; max-width: 900px; margin: 0 auto; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">\n${richFallbackBody}\n</div>\n</div>`
        );
      }
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  return res.status(httpStatus).send(html);
}
