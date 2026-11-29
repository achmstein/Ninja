import type { Message } from '../i18n.gen'

// The assistant feature's strings, as the web alone has them (lib/i18n/index.ts)
export const assistantMessages = {
  assistantDescription: {
    en: 'Ask Claude or ChatGPT about your business in your own words: sales, profit, stock, staff. It reads your numbers live and changes something only when you confirm.',
    ar: 'اسأل Claude أو ChatGPT عن نشاطك بكلامك: المبيعات والأرباح والمخزون والموظفين. يقرأ أرقامك مباشرةً، ولا يغيّر شيئًا إلا بعد تأكيدك.',
  },
  assistantAddressHint: {
    en: "Add it once in Claude or ChatGPT and sign in with your owner account. That's all the setup there is.",
    ar: 'أضِفه مرة واحدة في Claude أو ChatGPT وسجّل الدخول بحساب المالك. هذا كل الإعداد المطلوب.',
  },
  assistantCommandCopied: { en: 'Command copied', ar: 'تم نسخ الأمر' },
  assistantPromptCopied: { en: 'Question copied: paste it into your chat', ar: 'تم نسخ السؤال: الصقه في المحادثة' },
  assistantTopicSales: { en: 'Sales', ar: 'المبيعات' },
  assistantTopicProfit: { en: 'Profit', ar: 'الأرباح' },
  assistantTopicExpenses: { en: 'Expenses', ar: 'المصروفات' },
  assistantTopicStock: { en: 'Stock', ar: 'المخزون' },
  assistantTopicStaff: { en: 'Staff', ar: 'الموظفون' },
  assistantTopicDrawer: { en: 'The drawer', ar: 'الدرج' },
  assistantTopicMenu: { en: 'The menu and its recipes', ar: 'المنيو والوصفات' },
  assistantTopicSetup: {
    en: 'Setting up branches, tables, staff and suppliers',
    ar: 'إعداد الفروع والطاولات والموظفين والموردين',
  },
  assistantClaude1: {
    en: 'On claude.ai or in the Claude desktop app, open Settings → Connectors.',
    ar: 'على claude.ai أو في تطبيق Claude لسطح المكتب، افتح Settings ← Connectors.',
  },
  assistantClaudeClientId: {
    en: 'Under the address, open Advanced settings and put ninja-mcp in OAuth Client ID; leave the secret empty. It is the sign-in your business made for Claude: without it Claude may fail to connect.',
    ar: 'تحت العنوان، افتح Advanced settings وضع ninja-mcp في OAuth Client ID، واترك الـ secret فارغًا. هذا هو الدخول الذي أعدّه نشاطك لـ Claude، ومن دونه قد يتعذّر على Claude الاتصال.',
  },
  assistantClaude3: {
    en: 'Choose Connect, sign in with your ninja owner account, and allow access.',
    ar: 'اختر Connect، وسجّل الدخول بحساب المالك في ninja، ثم اسمح بالوصول.',
  },
  assistantClaude4: {
    en: "In a new chat, switch the connector on from the tools menu and ask. It then works in Claude's phone app too.",
    ar: 'في محادثة جديدة، فعّل الموصل من قائمة الأدوات واسأل. وبعدها يعمل أيضًا في تطبيق Claude على الموبايل.',
  },
  assistantClaudeCode1: { en: 'Run this once in a terminal:', ar: 'شغّل هذا الأمر مرة واحدة في الطرفية:' },
  assistantClaudeCode2: {
    en: 'Start Claude Code, type /mcp, pick ninja and choose Authenticate.',
    ar: 'افتح Claude Code، واكتب ‎/mcp‎، واختر ninja ثم Authenticate.',
  },
  assistantClaudeCode3: {
    en: 'Sign in with your ninja owner account in the browser window that opens.',
    ar: 'سجّل الدخول بحساب المالك في ninja في نافذة المتصفح التي تُفتح.',
  },
  assistantClaudeCode4: {
    en: 'Back in Claude Code, ask about your business.',
    ar: 'ارجع إلى Claude Code واسأل عن نشاطك.',
  },
  assistantChatGpt1: {
    en: 'On chatgpt.com, open Settings → Connectors and turn on Developer mode under Advanced. Your plan must allow custom connectors.',
    ar: 'على chatgpt.com، افتح Settings ← Connectors وفعّل Developer mode من Advanced. يجب أن تسمح باقتك بالموصلات المخصصة.',
  },
  assistantChatGpt3: {
    en: 'Sign in with your ninja owner account when asked, and allow access.',
    ar: 'سجّل الدخول بحساب المالك في ninja عند الطلب، ثم اسمح بالوصول.',
  },
  assistantChatGpt4: {
    en: 'In a new chat, add the connector from the + menu and ask.',
    ar: 'في محادثة جديدة، أضِف الموصل من قائمة + واسأل.',
  },
  assistantAskHint: {
    en: 'In Arabic or English. Tap a question to copy it.',
    ar: 'بالعربية أو الإنجليزية. اضغط على سؤال لنسخه.',
  },
  assistantAsk1: {
    en: "How were today's sales compared with the same day last week?",
    ar: 'كيف كانت مبيعات اليوم مقارنةً بنفس اليوم من الأسبوع الماضي؟',
  },
  assistantAsk2: {
    en: 'What was my profit this month, and what were the biggest expenses?',
    ar: 'كم كان ربحي هذا الشهر، وما أكبر المصروفات؟',
  },
  assistantAsk3: {
    en: "What's running low in stock, and what do I owe my suppliers?",
    ar: 'ما الذي أوشك على النفاد في المخزون، وكم أدين للموردين؟',
  },
  assistantAsk4: {
    en: 'Who is on shift now, and how much should be in the drawer?',
    ar: 'من في الوردية الآن، وكم يجب أن يكون في الدرج؟',
  },
  assistantAsk5: {
    en: 'Record a 350 expense for milk, paid from the drawer.',
    ar: 'سجّل مصروفًا بقيمة 350 للحليب، مدفوعًا من الدرج.',
  },
  assistantAsk6: { en: 'Mark the cheesecake as sold out.', ar: 'علّم التشيز كيك على أنه نفد.' },
  assistantAsk7: {
    en: 'Add a Spanish latte, 85, regular and large, with oat milk: 18 g beans, 200 ml milk, 30 ml condensed milk; large 300 ml milk.',
    ar: 'أضف سبانش لاتيه بسعر ٨٥، عادي وكبير، مع حليب الشوفان: ١٨ جرام بن، ٢٠٠ مللي حليب، ٣٠ مللي حليب مكثف؛ والكبير ٣٠٠ مللي حليب.',
  },
  assistantAsk8: {
    en: 'Which items have the lowest margin, and what makes them cost so much?',
    ar: 'أي الأصناف هامشها أقل، وما الذي يرفع تكلفتها إلى هذا الحد؟',
  },
  assistantWriteTag: { en: 'Asks you first', ar: 'يسألك أولًا' },
  assistantSafeTitle: { en: 'How it stays safe', ar: 'كيف تبقى بياناتك آمنة' },
  assistantSafeOwner: {
    en: "Only the owner can sign in. Managers' and cashiers' accounts are refused.",
    ar: 'لا يسجّل الدخول إلا المالك. حسابات المديرين والكاشير تُرفض.',
  },
  assistantSafeConfirm: {
    en: 'Every change is shown to you first, and happens only when you confirm it.',
    ar: 'كل تغيير يُعرض عليك أولًا، ولا يتم إلا بعد تأكيدك.',
  },
  assistantSafeChats: {
    en: 'Your chats stay in your own Claude or ChatGPT account. ninja runs no AI model for this.',
    ar: 'محادثاتك تبقى في حسابك على Claude أو ChatGPT. لا يشغّل ninja أي نموذج ذكاء اصطناعي لهذا.',
  },
  assistantSafeDisconnect: {
    en: 'Remove the connector from the same settings to cut access at any time.',
    ar: 'احذف الموصل من نفس الإعدادات لإيقاف الوصول في أي وقت.',
  },
  assistantTroubleTitle: { en: 'Having trouble?', ar: 'تواجه مشكلة؟' },
  assistantTroubleOwnerQ: { en: "The sign-in says you're not allowed", ar: 'تسجيل الدخول يقول إنه غير مسموح لك' },
  assistantTroubleOwnerA: {
    en: "Only the owner's account can connect. Sign in with the account that has the Owner role, not a manager's or a cashier's.",
    ar: 'لا يمكن الربط إلا بحساب المالك. سجّل الدخول بالحساب الذي له دور المالك، وليس بحساب مدير أو كاشير.',
  },
  assistantTroubleReachQ: { en: "The connector can't reach the address", ar: 'الموصل لا يستطيع الوصول إلى العنوان' },
  assistantTroubleReachA: {
    en: "Check the address was pasted whole, ending in /mcp, and that your business's system is running: if this admin page loads, it is. Then try again in a minute.",
    ar: 'تأكد أن العنوان لُصق كاملًا وينتهي بـ ‎/mcp‎، وأن نظام نشاطك يعمل: إذا كانت لوحة الإدارة هذه تفتح فهو يعمل. ثم حاول مرة أخرى بعد دقيقة.',
  },
  assistantTroubleChatGptQ: { en: "ChatGPT doesn't offer custom connectors", ar: 'ChatGPT لا يعرض الموصلات المخصصة' },
  assistantTroubleChatGptA: {
    en: "Custom connectors need Developer mode, and not every ChatGPT plan has it. Check your plan's settings, or use Claude instead.",
    ar: 'الموصلات المخصصة تحتاج Developer mode، وليست كل باقات ChatGPT تتيحه. راجع إعدادات باقتك، أو استخدم Claude بدلًا منه.',
  },
  // The assistant's personality: how it speaks, from the business's brand
  assistantPersonalityTitle: { en: 'Personality', ar: 'الشخصية' },
  assistantPersonalityHint: {
    en: 'How your assistant speaks to you. Leave anything as it is to keep the default.',
    ar: 'طريقة حديث مساعد نينجا معك. اترك أي خيار كما هو للإبقاء على الإعداد الافتراضي.',
  },
  assistantTone: { en: 'Tone', ar: 'أسلوب الإجابة' },
  assistantToneBrief: { en: 'Brief', ar: 'مختصر' },
  assistantToneDetailed: { en: 'Detailed', ar: 'مفصّل' },
  assistantManner: { en: 'Manner', ar: 'طريقة التعامل' },
  assistantMannerFriendly: { en: 'Friendly', ar: 'ودود' },
  assistantMannerFormal: { en: 'Formal', ar: 'رسمي' },
  assistantLanguage: { en: 'Language', ar: 'اللغة' },
  assistantLanguageMatch: { en: 'Match my language', ar: 'نفس لغتي' },
  assistantLanguageEn: { en: 'English', ar: 'الإنجليزية' },
  assistantLanguageArEg: { en: 'Egyptian Arabic', ar: 'العامية المصرية' },
  assistantLanguageAr: { en: 'Modern Standard Arabic', ar: 'العربية الفصحى' },
  assistantNotes: { en: 'Notes for your assistant', ar: 'ملاحظات لمساعد نينجا' },
  assistantNotesHint: {
    en: 'Anything it should know about your business. For example: “We call the terrace tables T1–T4”, “Flag any discount over 20%”.',
    ar: 'أي شيء يجب أن يعرفه عن نشاطك. مثلًا: «نسمّي طاولات التراس T1–T4»، «نبّهني إلى أي خصم يزيد على 20٪».',
  },
  assistantPreview: {
    en: 'It will introduce itself as Ninja and answer {tone}, {manner}, {language}.',
    ar: 'سيقدّم نفسه باسم Ninja ويجيب {tone}، {manner}، {language}.',
  },
  assistantPreviewBrief: { en: 'briefly', ar: 'باختصار' },
  assistantPreviewDetailed: { en: 'in detail', ar: 'بالتفصيل' },
  assistantPreviewFriendly: { en: 'in a friendly way', ar: 'بأسلوب ودود' },
  assistantPreviewFormal: { en: 'formally', ar: 'بأسلوب رسمي' },
  assistantPreviewMatch: { en: 'in the language you write in', ar: 'باللغة التي تكتب بها' },
  assistantPreviewEn: { en: 'in English', ar: 'بالإنجليزية' },
  assistantPreviewArEg: { en: 'in Egyptian Arabic', ar: 'بالعامية المصرية' },
  assistantPreviewAr: { en: 'in Modern Standard Arabic', ar: 'بالعربية الفصحى' },
  assistantPersonalityTakesEffect: {
    en: 'Takes effect the next time Claude or ChatGPT connects (within a minute).',
    ar: 'يسري التغيير في المرة التالية التي يتصل فيها Claude أو ChatGPT (خلال دقيقة).',
  },
  assistantPersonalitySaved: { en: 'Personality saved', ar: 'تم حفظ الشخصية' },
  assistantPersonalitySaveFailed: { en: 'Could not save the personality', ar: 'تعذّر حفظ الشخصية' },
  // Ready-made routines: the assistant's MCP prompts, in Claude's / and + menus
  assistantRoutinesTitle: { en: 'Ready-made routines', ar: 'مهام جاهزة' },
  assistantRoutinesHint: {
    en: 'In Claude, type / and choose one, or pick it from the + menu. In ChatGPT, copy its request and paste it into your chat.',
    ar: 'في Claude، اكتب / واختر إحداها، أو اخترها من قائمة +. وفي ChatGPT، انسخ طلبها والصقه في المحادثة.',
  },
  assistantRoutinesBranch: {
    en: 'Each covers every branch, or one you name.',
    ar: 'تشمل كل منها جميع الفروع، أو فرعًا واحدًا تحدده.',
  },
  assistantRoutineMorning: { en: 'Morning briefing', ar: 'ملخص الصباح' },
  assistantRoutineMorningAbout: {
    en: "Yesterday at a glance: sales against the same day last week, what sold, what's running low, and anything left open.",
    ar: 'الأمس في لمحة: المبيعات مقارنةً بنفس اليوم من الأسبوع الماضي، وما بيع، وما أوشك على النفاد، وأي شيء لم يُغلق.',
  },
  assistantRoutineMorningAsk: { en: 'Give me my morning briefing', ar: 'أعطني ملخص الصباح' },
  assistantRoutineClose: { en: 'Close the day', ar: 'إغلاق اليوم' },
  assistantRoutineCloseAbout: {
    en: "Today's takings by payment method, the drawer against what it should hold, refunds and discounts, and anything unusual.",
    ar: 'إيرادات اليوم حسب طريقة الدفع، والدرج مقارنةً بما يجب أن يحتويه، والمرتجعات والخصومات، وأي شيء غير معتاد.',
  },
  assistantRoutineCloseAsk: { en: 'Help me close the day', ar: 'ساعدني في إغلاق اليوم' },
  assistantRoutineWeekly: { en: 'Weekly review', ar: 'المراجعة الأسبوعية' },
  assistantRoutineWeeklyAbout: {
    en: 'The last seven days: the sales and profit trend, the biggest costs, staff cost, and what to change.',
    ar: 'آخر سبعة أيام: اتجاه المبيعات والأرباح، وأكبر التكاليف، وتكلفة الموظفين، وما يجب تغييره.',
  },
  assistantRoutineWeeklyAsk: { en: 'Give me my weekly review', ar: 'أعطني المراجعة الأسبوعية' },
  assistantRoutineRestock: { en: 'Restock check', ar: 'مراجعة إعادة الطلب' },
  assistantRoutineRestockAbout: {
    en: "What's under its reorder level, how fast it's going, and what to order from which supplier.",
    ar: 'ما هو تحت حد إعادة الطلب، وسرعة استهلاكه، وماذا تطلب ومن أي مورد.',
  },
  assistantRoutineRestockAsk: { en: 'Run a restock check', ar: 'راجع لي ما يحتاج إلى إعادة طلب' },
  assistantRoutineItem: { en: 'Add an item', ar: 'إضافة صنف' },
  assistantRoutineItemAbout: {
    en: 'A new item with its choices, its stock recipe and a photo, from one sentence; you check it before anything is made.',
    ar: 'صنف جديد باختياراته ووصفته في المخزون وصورته، من جملة واحدة؛ وتراجعه قبل تنفيذ أي شيء.',
  },
  assistantRoutineItemAsk: { en: 'Add an item to the menu', ar: 'أضف صنفًا إلى المنيو' },
  assistantRoutineMargins: { en: 'Menu margins', ar: 'هوامش المنيو' },
  assistantRoutineMarginsAbout: {
    en: 'The items that earn the least on each sale, what their ingredients cost, and one change for each.',
    ar: 'الأصناف الأقل ربحًا في كل عملية بيع، وتكلفة مكوناتها، وتعديل واحد لكل صنف.',
  },
  assistantRoutineMarginsAsk: { en: 'Check my menu margins', ar: 'راجع هوامش المنيو' },
  assistantRoutineCopy: { en: 'Copy request', ar: 'نسخ الطلب' },
  assistantRoutineCopied: { en: 'Request copied: paste it into your chat', ar: 'تم نسخ الطلب: الصقه في المحادثة' },
  // AI assistant: fill in the other language
  assistFillOtherLanguage: { en: 'Fill in the other language', ar: 'أكمل اللغة الأخرى' },
  assistNeedsOneSide: { en: 'Type the name in one language first', ar: 'اكتب الاسم بإحدى اللغتين أولًا' },
  assistTypeSomethingFirst: {
    en: 'Type something first: the rest is filled in from it',
    ar: 'اكتب شيئًا أولًا: يُكمَل الباقي منه',
  },
  assistFilledCount: {
    plural: 'count',
    en: {
      one: 'Filled in 1 field: check it before saving',
      other: 'Filled in {count} fields: check them before saving',
    },
    ar: {
      zero: 'لم يُكمَل أي حقل',
      one: 'أُكمل حقل واحد: راجعه قبل الحفظ',
      two: 'أُكمل حقلان: راجعهما قبل الحفظ',
      few: 'أُكملت {count} حقول: راجعها قبل الحفظ',
      other: 'أُكمل {count} حقلًا: راجعها قبل الحفظ',
    },
  },
  assistFilledNone: { en: 'Nothing more to fill in from what is typed', ar: 'لا شيء آخر يمكن إكماله مما كُتب' },
  assistBothFilled: { en: 'Both languages are already filled in', ar: 'اللغتان مكتوبتان بالفعل' },
  assistBusy: { en: 'The assistant is busy; try again in a minute', ar: 'مساعد نينجا مشغول؛ حاول مجددًا بعد دقيقة' },
  assistQuota: {
    en: "Ninja's allowance is used up for now; it comes back in about {wait}",
    ar: 'رصيد مساعد نينجا نفد حاليًا؛ يعود خلال {wait} تقريبًا',
  },
  assistUnavailable: { en: 'The assistant is not set up on this server', ar: 'مساعد نينجا غير مُهيّأ على هذا الخادم' },
  assistFailed: { en: 'The assistant could not answer; try again', ar: 'تعذّر على مساعد نينجا الرد؛ حاول مجددًا' },
  assistTimedOut: { en: 'The assistant took too long; try again', ar: 'استغرق مساعد نينجا وقتًا طويلًا؛ حاول مجددًا' },
  assistTooLong: {
    en: 'Too much for the assistant at once; send less (one page, fewer items)',
    ar: 'هذا كثير على مساعد نينجا دفعة واحدة؛ أرسل أقل (صفحة واحدة أو أصناف أقل)',
  },
  assistKeyRejected: {
    en: "The AI provider rejected this server's key; ask the platform to check it",
    ar: 'مزوّد الذكاء الاصطناعي رفض مفتاح الخادم؛ اطلب من المنصة مراجعته',
  },
  // The assistant page: pick the app, then its steps
  assistantTabConnect: { en: 'Connect', ar: 'الربط' },
  assistantTabRoutines: { en: 'Routines', ar: 'المهام' },
  assistantPickApp: { en: 'Which app do you use?', ar: 'أي تطبيق تستخدم؟' },
  assistantClaudeWhereShort: { en: 'Web, desktop and phone', ar: 'الويب وسطح المكتب والموبايل' },
  assistantChatGptWhereShort: { en: 'Plans with custom connectors', ar: 'باقات تدعم الموصلات المخصصة' },
  assistantStepsTitle: { en: 'Connect {app}', ar: 'اربطه بـ {app}' },
  assistantStepClaude1: { en: 'Open Settings → Connectors', ar: 'افتح Settings ← Connectors' },
  assistantStepClaude2: {
    en: 'Add custom connector, name it “{name}” and paste:',
    ar: 'اختر Add custom connector، وسمّه «{name}»، والصق:',
  },
  assistantStepClaudeClientId: {
    en: 'Open Advanced settings and paste this as the OAuth Client ID:',
    ar: 'افتح Advanced settings والصق هذا في OAuth Client ID:',
  },
  assistantClientIdCopied: { en: 'Client ID copied', ar: 'تم نسخ الـ Client ID' },
  assistantStepClaude3: { en: 'Choose Connect and sign in as the owner', ar: 'اختر Connect وسجّل الدخول بحساب المالك' },
  assistantStepClaude4: { en: 'Switch it on in a new chat, and ask', ar: 'فعّله في محادثة جديدة، واسأل' },
  assistantStepChatGpt1: {
    en: 'Open Settings → Connectors, turn on Developer mode',
    ar: 'افتح Settings ← Connectors، وفعّل Developer mode',
  },
  assistantStepChatGpt2: {
    en: 'Choose Create, name it “{name}”, pick OAuth and paste:',
    ar: 'اختر Create، وسمّه «{name}»، واختر OAuth، والصق:',
  },
  assistantStepChatGpt3: { en: 'Sign in as the owner and allow access', ar: 'سجّل الدخول بحساب المالك واسمح بالوصول' },
  assistantStepChatGpt4: {
    en: 'Add it from the + menu in a new chat, and ask',
    ar: 'أضِفه من قائمة + في محادثة جديدة، واسأل',
  },
  assistantClaudeCodeToggle: { en: 'Using Claude Code in a terminal?', ar: 'تستخدم Claude Code من الطرفية؟' },
  assistantTryTitle: { en: 'Then try asking', ar: 'ثم جرّب أن تسأل' },
  assistantAskAbout: { en: 'Ask about:', ar: 'اسأله عن:' },
} satisfies Record<string, Message>
