// UI translations. Swedish, Arabic (RTL), Somali. Pure module — strings only,
// no imports from ui/services/app/model.
//
// NOTE: the official Arbetsförmedlingen activity report export (report/) stays
// Swedish regardless of UI language — it is a government document. Only the
// on-screen chrome is translated. Screen labels for employment type / survey
// live here (uiEmploymentTypeLabel/uiSurveyLabel); the Swedish export labels
// stay in report/activityReport.

import type { EmploymentType } from "../model/types";

export type Lang = "sv" | "ar" | "so";

export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: "sv", label: "Svenska" },
  { code: "ar", label: "العربية" },
  { code: "so", label: "Soomaali" },
];

export function dirFor(lang: Lang): "ltr" | "rtl" {
  return lang === "ar" ? "rtl" : "ltr";
}

type Dict = Record<string, string>;

const sv: Dict = {
  tagline: "Sök jobb, ansök snabbt — aktivitetsrapporten bygger sig själv.",
  "lang.aria": "Välj språk",
  "tab.jobb": "Jobb",
  "tab.profil": "Profil",
  "tab.ansokningar": "Ansökningar",
  // Kort nog för bottennavigationens etikett — vyn heter fortfarande
  // aktivitetsrapport i rubrik och texter.
  "tab.rapport": "Rapport",
  "tab.oversikt": "Översikt",
  "overview.intro":
    "En översikt att gå igenom med din coach. Byggd från dina loggade ansökningar för perioden.",
  "overview.total": "Ansökningar i perioden",
  "overview.survey": "Med urvalsfrågor besvarade",
  "overview.byType": "Per anställningsform",
  "overview.byMunicipality": "Per ort",
  "overview.byWeek": "Per vecka",
  "overview.empty":
    "Inga ansökningar i perioden än. Sök jobb och ansök så fylls översikten på.",
  "footer.pre": "Jobbannonser från",
  "footer.link": "Arbetsförmedlingens JobTech-API",
  "footer.post": "(Platsbanken), data under licens CC-BY-SA.",

  "search.qPlaceholder": "Yrke eller sökord, t.ex. lokalvårdare",
  "search.qSuggestions": "Yrkesförslag",
  "search.ortLabel": "Ort",
  "search.ortPlaceholder": "Alla orter — skriv ort eller län",
  "search.ortPlaceholderMore": "Lägg till fler orter eller län",
  "search.ortClearAria": "Rensa valda orter",
  "search.ortChosenLabel": "Valda orter",
  "search.ortRemoveAria": "Ta bort ort: {name}",
  "search.ortRegionBadge": "hela länet",
  "search.ortNoMatch": "Ingen ort matchar",
  "search.allExtent": "All omfattning",
  "search.submit": "Sök jobb",
  "search.searching": "Söker…",
  "search.hint": "Börja med att skriva ett yrke, till exempel lokalvårdare.",
  "filter.simpleApply": "Bara enkel ansökan (namn, CV och brev räcker)",
  "filter.simpleApplyCount": "Bara enkel ansökan — {shown} av {fetched} jobb",
  "filter.callable": "Går att ringa (telefonnummer i annonsen)",
  "filter.callableCount": "Går att ringa — {shown} av {fetched} jobb",
  "filter.support": "Nämner anställningsstöd (nystartsjobb m.m.)",
  "filter.supportCount": "Nämner anställningsstöd — {shown} av {fetched} jobb",
  "filter.openForAll":
    "Öppen för alla — arbetsgivaren fokuserar på kompetens, inte förutsättningar",
  "filters.more": "Fler filter",
  "filters.moreActive": "Fler filter ({n} på)",
  "filters.hide": "Dölj fler filter",
  "search.didYouMean": "Menade du {name}?",
  "results.count": "{total} annonser hittade, visar {shown}.",
  "results.loadMore": "Visa fler jobb ({n} kvar)",
  "results.loadingMore": "Hämtar fler jobb…",
  "results.simpleCount":
    "{shown} jobb med enkel ansökan. {total} annonser finns totalt.",
  "results.showAllChannels": "Visa alla ansökningssätt ({n} jobb)",
  "freshness.now": "Senast hämtad just nu.",
  "freshness.minutes": "Senast hämtad för {n} min sedan.",
  "freshness.hours": "Senast hämtad för {n} tim sedan.",
  "results.newSince": "{n} nya sedan du senast körde sökningen.",
  "results.newSinceNone": "Inga nya sedan du senast körde sökningen.",
  "results.none":
    "Inga annonser matchade sökningen. Prova ett annat yrke eller en annan ort.",
  "results.noneSimple":
    "Inget av de {fetched} jobben går att söka med bara namn, CV och brev — arbetsgivarna kräver mer.",
  "results.noneFiltered":
    "Inget av de {fetched} hämtade jobben matchar filtren du valt.",
  "results.clearFilters": "Visa alla {n} hämtade jobb",
  "external.show": "Visa {n} jobb från andra sajter",
  "external.hide": "Dölj jobb från andra sajter",
  "external.note":
    "Dessa annonser kommer från andra jobbsajter (via Arbetsförmedlingens öppna data) och ansökan sker med formulär på deras sajt — de omfattas inte av enkel ansökan.",
  "savedSearch.title": "Dina sökningar — tryck för att söka igen",
  "savedSearch.removeAria": "Ta bort sparad sökning: {name}",
  "job.alreadyApplied": "✓ Du sökte den {date}",
  "apply.duplicate":
    "Du loggade redan en ansökan till det här jobbet den {date}. Dubbletter i aktivitetsrapporten kan bli ifrågasatta — logga bara om du verkligen sökte igen.",
  "notice.logged": "Ansökan loggad ✓ Den kommer med i aktivitetsrapporten.",
  "notice.removed": "Ansökan borttagen.",
  "notice.undo": "Ångra",
  "notice.undone": "Ångrat.",
  "copy.failed": "Kunde inte kopiera — markera texten och kopiera själv.",
  "copy.aria": "Kopiera {value}",
  "claim.title": "Det finns sparade uppgifter på den här enheten",
  "claim.body":
    "Innan du loggade in fanns {n} ansökningar sparade på den här enheten, utan konto. Är de dina — vill du flytta in dem i ditt konto?",
  "claim.bodyCv":
    "Innan du loggade in fanns {n} ansökningar och ett CV sparade på den här enheten, utan konto. Är de dina — vill du flytta in dem i ditt konto?",
  "claim.yes": "Ja, de är mina — flytta in dem",
  "claim.no": "Nej, lämna dem utanför mitt konto",
  "job.ad": "Annons ↗",
  "job.apply": "Ansök",
  "job.close": "Stäng",
  "job.callable": "Går att ringa",
  "search.onDateLabel": "Visa jobb som fanns ute ett visst datum (valfritt)",
  "search.onDateHelp":
    "Lämna tomt för jobb som är ute nu. Väljer du ett datum visas även annonser som tagits bort sedan dess.",
  "search.onDateClear": "Visa jobb som är ute nu",
  "results.onDate":
    'Visar jobb som fanns ute {date}. Annonser märkta "Borttagen" går inte längre att söka.',
  "job.archived": "Borttagen annons",
  "job.published": "Annonserad {date}",
  "job.deadline": "Sök senast {date}",
  // Alltid "nämner" — härlett ur annonsens fritext, aldrig ett verifierat faktum.
  "job.mentions": "nämner {form}",
  "support.nystartsjobb": "nystartsjobb",
  "support.utvecklingsgarantin": "jobb- och utvecklingsgarantin",
  "support.introduktionsjobb": "introduktionsjobb",
  "support.lonebidrag": "lönebidrag",
  "support.stod": "anställningsstöd",
  "apply.callTitle": "Ring arbetsgivaren direkt",
  "apply.call": "Ring {phone}",
  "apply.supportNote":
    "Arbetsgivaren nämner {forms} i annonstexten — nämn det när du hör av dig.",

  "apply.openUrl": "Öppna ansökningssidan ↗",
  "apply.email": "Skicka ansökan via e-post ({email})",
  "apply.instructions": "Se ansökningsinstruktioner i annonsen ↗",
  "apply.letterLabel": "Personligt brev (anpassat för den här tjänsten)",
  "apply.copyLetter": "Kopiera brev",
  "apply.copied": "Kopierat ✓",
  "apply.resetLetter": "Återställ från grundbrev",
  "apply.improveAi": "✨ Förbättra med AI",
  "apply.improving": "Förbättrar…",
  "apply.aiNoKey":
    "Lägg till din egen AI-nyckel under Profil för att förbättra brevet med AI (valfritt).",
  "ai.title": "AI-brev (valfritt)",
  "ai.body":
    "Vill du att AI ska finslipa dina brev kan du klistra in din egen Anthropic-nyckel. Den sparas bara lokalt i den här webbläsaren, skickas bara till Anthropic när du klickar “Förbättra med AI”, och ingår aldrig i din dataexport. Utan nyckel fungerar breven ändå — de anpassas per jobb.",
  "ai.keyLabel": "Anthropic API-nyckel",
  "ai.saved": "Sparad ✓",
  "apply.noProfileTip":
    "Tips: fyll i din profil och ditt grundbrev så anpassas brevet per jobb.",
  "apply.sendWithCv": "Skicka ansökan med CV",
  "apply.quickSend": "Skicka ansökan",
  "apply.quickEdit": "Ändra brev",
  "apply.sendConfirm":
    "Skickas till {email} med {fileName} bifogat. Arbetsgivarens svar går till {reply}, och du får en kopia i din mejl.",
  "apply.sendNow": "Skicka nu",
  "apply.sendCancel": "Avbryt",
  "apply.sending": "Skickar…",
  "apply.cvAuto": "Ditt CV ({fileName}) bifogas automatiskt när du skickar.",
  "notice.sentLogged": "Ansökan skickad med CV och loggad.",
  "apply.cvReady":
    "Ditt CV ({fileName}) laddas ner när du klickar på en mejllänk — bifoga det sedan med gemet i mejlet.",
  "apply.cvTip":
    "Tips: ladda upp ditt CV under Profil så har du det redo att bifoga.",
  "apply.yourDetails": "Dina uppgifter (klicka för att kopiera)",
  "apply.copied1": "Kopierat ✓",
  "field.birthYear": "Födelseår",
  "apply.date": "Datum",
  "apply.employmentType": "Anställningsform",
  "apply.choose": "Välj…",
  "apply.ort": "Ort",
  "apply.surveyAnswered": "Besvarade urvalsfrågor",
  "apply.forReport": "Till aktivitetsrapporten",
  "apply.log": "Logga ansökan",
  "apply.downloadCv": "Ladda ner CV",
  "apply.sentQuestion": "Skickade du ansökan till {employer}?",
  "apply.sentYes": "Ja, logga den",
  "apply.sentNotYet": "Inte än",
  "apply.mailAlt": "Öppnas inget mejlprogram? Skicka via",
  "apply.draftInGmail": "✉️ Lägg utkast i min Gmail — CV:t bifogas",
  "apply.drafting": "Skapar utkast…",
  "apply.draftDoneCv":
    "Klart! Utkastet med CV ligger i din Gmail under Utkast — öppna, granska och skicka.",
  "apply.draftDone":
    "Klart! Utkastet ligger i din Gmail under Utkast — öppna, granska och skicka.",

  "employment.heltid": "Heltid",
  "employment.deltid": "Deltid",
  "employment.timanstalld": "Timanställd",
  "survey.yes": "Ja",
  "survey.no": "Nej",

  "consent.title": "Samtycke",
  "consent.body":
    "För att spara din profil, ditt CV och dina ansökningar behöver du samtycka till att Sökt lagrar dina personuppgifter. Utan konto sparas allt bara lokalt i den här webbläsaren. Loggar du in synkas din profil, dina ansökningar och ditt CV till ditt konto hos Sökt, så att du når dem från alla dina enheter. Inget delas med någon annan, och du kan när som helst exportera eller radera allt.",
  "consent.checkbox": "Jag samtycker till att mina uppgifter sparas lokalt.",
  "consent.continue": "Fortsätt",
  "profile.loading": "Laddar…",

  "cv.title": "CV",
  "cv.charsRead": "{n} tecken inlästa",
  "cv.noText": "ingen text inläst",
  "cv.download": "Ladda ner",
  "cv.remove": "Ta bort CV",
  "cv.empty":
    "Ladda upp ditt CV som PDF så har du det redo att bifoga vid varje ansökan.",
  "cv.uploadAria": "Ladda upp CV",
  "cv.reading": "Läser in CV…",

  "data.title": "Dina uppgifter",
  "data.body":
    "Ta en säkerhetskopia av allt du sparat — profil, ansökningar, sparade sökningar och ditt CV — i en fil. Spara den någonstans säkert: om webbläsaren rensas, telefonen går sönder eller du byter dator kan du läsa tillbaka den här. Du kan också radera allt.",
  "data.export": "Ladda ner säkerhetskopia",
  "data.import": "Läs in säkerhetskopia",
  "data.restoredApplications": "{n} ansökningar tillagda.",
  "data.restoredCv": "CV återställt.",
  "data.restoredDropped": "{n} rader gick inte att läsa och hoppades över.",
  "data.deleteConfirm": "Ja, radera allt",
  "data.cancel": "Avbryt",
  "data.delete": "Radera all data",

  "profile.title": "Profil",
  "field.firstName": "Förnamn",
  "field.lastName": "Efternamn",
  "field.email": "E-post",
  "field.phone": "Telefon",
  "field.address": "Adress",
  "field.city": "Ort",
  "profile.baseLetter":
    "Personligt brev (grundversion, återanvänds vid varje ansökan)",
  "profile.baseLetterPlaceholder":
    "Skriv ditt grundbrev en gång — det följer med i varje ansökan.",
  "profile.save": "Spara profil",
  "profile.saved": "Sparad ✓",
  "profile.emailDiffers":
    "Obs: detta är inte adressen du loggar in med. Arbetsgivarnas svar och dina kopior skickas hit — kontrollera stavningen noga.",
  "profile.useAccountEmail": "Använd {account}",

  "apps.empty":
    "Inga loggade ansökningar ännu. Sök jobb och ansök så hamnar de här.",
  "apps.removeAria": "Ta bort ansökan: {title}",
  "apps.remove": "Ta bort",
  "apps.filterStatusLabel": "Visa",
  "apps.filterAll": "Alla",
  "apps.filterUnreported": "Ej rapporterade",
  "apps.filterReported": "Rapporterade",
  "apps.filterMonthLabel": "Månad",
  "apps.filterAllMonths": "Alla månader",
  "apps.filterNone": "Inga ansökningar matchar filtret.",
  "apps.filterReset": "Visa alla",
  "reported.mark": "Markera som rapporterad",
  "reported.unmark": "Rapporterad ✓ (ångra)",
  "reported.status": "Rapporterad till AF {date}",
  "reported.markAria": "Markera som rapporterad: {title}",
  "reported.unmarkAria": "Rapporterad ✓ (ångra): {title}",
  "notice.reportedMarked": "Markerad som rapporterad ✓",
  "notice.reportedAllMarked": "Alla markerade som rapporterade ✓",
  "notice.reportedUnmarked": "Markeringen är borttagen.",

  "manual.add": "+ Lägg till en ansökan du gjort själv",
  "manual.intro":
    "Sökte du ett jobb utanför Sökt — på plats, via telefon, från ett tips eller en annons du hittat någon annanstans? Lägg till den här så kommer den med i aktivitetsrapporten.",
  "manual.save": "Spara ansökan",
  "manual.required": "Fyll i det här",

  "account.title": "Ditt konto",
  "account.signIn": "Logga in",
  "account.signedIn": "Ditt konto",
  "account.intro":
    "Du behöver inget konto för att använda Sökt. Loggar du in kan du nå dina ansökningar från flera enheter — om telefonen går sönder, webbläsaren rensas eller du sitter vid en annan dator. Inget lösenord: vi mejlar en sexsiffrig kod.",
  "account.sendCode": "Skicka kod",
  "account.sending": "Skickar…",
  "account.codeSent":
    "Vi skickade en sexsiffrig kod till {email}. Kolla skräpposten om den dröjer.",
  "account.codeLabel": "Koden från mejlet",
  "account.verifying": "Loggar in…",
  "account.changeEmail": "Byt e-postadress",
  "account.close": "Stäng",
  "account.badEmail": "Kontrollera e-postadressen.",
  "account.signedInAs": "Inloggad som {email}.",
  "account.syncExplained":
    "Din profil, dina ansökningar och ditt CV sparas nu både här och på ditt konto, så du ser dem på alla enheter där du loggar in.",
  "account.signOut": "Logga ut",
  "account.delete": "Radera mitt konto",
  "account.deleteExplained":
    "Raderar du kontot försvinner det och allt som ligger i det, direkt och för alltid. Dina uppgifter på den här enheten rörs inte — dem raderar du separat under Profil.",
  "account.deleteConfirm": "Ja, radera kontot",
  "account.optional": "Allt fungerar precis lika bra utan konto.",
  "account.syncing": "Synkar…",
  "account.synced": "Synkat ✓",
  "account.syncFailed":
    "Kunde inte synka just nu. Dina uppgifter finns kvar på den här enheten och synkas när det går igen.",
  "save.failedTitle": "Kunde inte spara på den här enheten",
  "save.failedBody":
    "Din senaste ändring finns på skärmen men kunde inte sparas — lagringen kan vara full. Ladda ner en säkerhetskopia under Profil innan du stänger appen.",

  "report.intro":
    "Rapporten byggs direkt från dina loggade ansökningar. Granska den och för in uppgifterna i Mina sidor hos Arbetsförmedlingen — Sökt skickar aldrig in något åt dig.",
  "report.from": "Från",
  "report.to": "Till",
  "report.copy": "Kopiera som text",
  "report.copied": "Kopierad ✓",
  "report.downloadCsv": "Ladda ner CSV",
  "report.downloadPdf": "Ladda ner PDF",
  "report.emptyPeriod": "Inga ansökningar i den valda perioden.",
  "report.markAll": "Markera alla {n} i perioden som rapporterade",
  "report.markOne": "Markera periodens enda ansökan som rapporterad",
  "report.onlyUnreported": "Visa bara ej rapporterade",
  "report.hiddenReported": "{n} redan rapporterade är dolda.",
  "report.hiddenReportedOne": "1 redan rapporterad är dold.",
  "report.allReportedNothing":
    "Alla ansökningar i perioden är redan rapporterade — inget att visa.",
  "report.deadline":
    "Lämna rapporten i Mina sidor senast den 14:e — {n} dagar kvar.",
  "report.deadlineLastDay":
    "Sista dagen att lämna rapporten i Mina sidor är idag.",

  "storage.brokenTitle": "Vi kunde inte läsa dina sparade uppgifter",
  "storage.brokenBody":
    "Appen startade tom, men ingenting är raderat — dina gamla uppgifter ligger kvar som en säkerhetskopia. Ladda ner den och visa den för din coach.",
  "storage.downloadBackup": "Ladda ner säkerhetskopia",

  "table.jobTitle": "Jobbtitel",
  "table.employer": "Arbetsgivare",
  "table.employmentType": "Anställningsform",
  "table.date": "Datum",
  "table.survey": "Urvalsfrågor",
  "table.ort": "Ort",
  "table.link": "Länk",
  "table.reported": "Rapporterad",
};

const ar: Dict = {
  tagline: "ابحث عن عمل، وقدّم بسرعة — يُبنى تقرير النشاط تلقائيًا.",
  "lang.aria": "اختر اللغة",
  "tab.jobb": "الوظائف",
  // Kort nog för bottennavigationen — vyns rubrik säger fortfarande
  // 'الملف الشخصي'.
  "tab.profil": "ملفي",
  "tab.ansokningar": "الطلبات",
  "tab.rapport": "التقرير",
  "tab.oversikt": "نظرة عامة",
  "overview.intro":
    "نظرة عامة لمراجعتها مع مدرّبك. مبنية من طلباتك المسجّلة للفترة.",
  "overview.total": "الطلبات في الفترة",
  "overview.survey": "مع الإجابة على أسئلة الفرز",
  "overview.byType": "حسب نوع التوظيف",
  "overview.byMunicipality": "حسب المدينة",
  "overview.byWeek": "حسب الأسبوع",
  "overview.empty":
    "لا توجد طلبات في الفترة بعد. ابحث عن وظائف وقدّم لتمتلئ النظرة العامة.",
  "footer.pre": "إعلانات الوظائف من",
  "footer.link": "واجهة JobTech التابعة لمصلحة التوظيف",
  "footer.post": "(Platsbanken)، البيانات بموجب ترخيص CC-BY-SA.",

  "search.qPlaceholder": "المهنة أو كلمة بحث، مثل عامل نظافة",
  "search.qSuggestions": "اقتراحات المهن",
  "search.ortLabel": "المدينة",
  "search.ortPlaceholder": "كل المدن — اكتب مدينة أو مقاطعة",
  "search.ortPlaceholderMore": "أضف مدنًا أو مقاطعات أخرى",
  "search.ortClearAria": "مسح المدن المختارة",
  "search.ortChosenLabel": "المدن المختارة",
  "search.ortRemoveAria": "إزالة المدينة: {name}",
  "search.ortRegionBadge": "المقاطعة كلها",
  "search.ortNoMatch": "لا توجد مدينة مطابقة",
  "search.allExtent": "كل أنواع الدوام",
  "search.submit": "ابحث عن وظائف",
  "search.searching": "جارٍ البحث…",
  "search.hint": "ابدأ بكتابة مهنة، مثل عامل نظافة.",
  "filter.simpleApply":
    "التقديم السهل فقط (يكفي الاسم والسيرة الذاتية والرسالة)",
  "filter.simpleApplyCount": "التقديم السهل فقط — {shown} من {fetched} وظيفة",
  "filter.callable": "يمكن الاتصال (رقم هاتف في الإعلان)",
  "filter.callableCount": "يمكن الاتصال — {shown} من {fetched} وظيفة",
  "filter.support": "يذكر دعم التوظيف (nystartsjobb وغيره)",
  "filter.supportCount": "يذكر دعم التوظيف — {shown} من {fetched} وظيفة",
  "filter.openForAll":
    "Öppen för alla — صاحب العمل يركّز على كفاءتك، لا على ظروفك",
  "filters.more": "مرشّحات إضافية",
  "filters.moreActive": "مرشّحات إضافية ({n} مفعّلة)",
  "filters.hide": "إخفاء المرشّحات الإضافية",
  "search.didYouMean": "هل تقصد {name}؟",
  "results.count": "تم العثور على {total} إعلانًا، عرض {shown}.",
  "results.loadMore": "اعرض وظائف أخرى (بقي {n})",
  "results.loadingMore": "يتم تحميل وظائف أخرى…",
  "results.simpleCount":
    "{shown} وظيفة بتقديم سهل. يوجد {total} إعلانًا إجمالًا.",
  "results.showAllChannels": "اعرض كل طرق التقديم ({n} وظيفة)",
  "freshness.now": "آخر تحديث الآن.",
  "freshness.minutes": "آخر تحديث قبل {n} دقيقة.",
  "freshness.hours": "آخر تحديث قبل {n} ساعة.",
  "results.newSince": "{n} جديدة منذ آخر مرة شغّلت فيها البحث.",
  "results.newSinceNone": "لا جديد منذ آخر مرة شغّلت فيها البحث.",
  "results.none": "لا توجد إعلانات مطابقة. جرّب مهنة أخرى أو مدينة أخرى.",
  "results.noneSimple":
    "لا يمكن التقديم على أي من الوظائف الـ{fetched} بالاسم والسيرة الذاتية والرسالة فقط — يطلب أصحاب العمل أكثر من ذلك.",
  "results.noneFiltered":
    "لا تطابق أي وظيفة من الوظائف الـ{fetched} المرشّحات التي اخترتها.",
  "results.clearFilters": "اعرض كل الوظائف الـ{n}",
  "external.show": "عرض {n} وظائف من مواقع أخرى",
  "external.hide": "إخفاء وظائف المواقع الأخرى",
  "external.note":
    "هذه الإعلانات تأتي من مواقع توظيف أخرى (عبر البيانات المفتوحة لمصلحة التوظيف) ويتم التقديم عبر نموذج على موقعها — لا يشملها التقديم السهل.",
  "savedSearch.title": "عمليات بحثك — اضغط للبحث من جديد",
  "savedSearch.removeAria": "حذف البحث المحفوظ: {name}",
  "job.alreadyApplied": "✓ قدّمت في {date}",
  "apply.duplicate":
    "سجّلت طلبًا لهذه الوظيفة في {date}. التكرار في تقرير النشاط قد يُثير تساؤلات — سجّل فقط إذا قدّمت فعلًا مرة أخرى.",
  "notice.logged": "تم تسجيل الطلب ✓ سيظهر في تقرير النشاط.",
  "notice.removed": "تم حذف الطلب.",
  "notice.undo": "تراجع",
  "notice.undone": "تم التراجع.",
  "copy.failed": "تعذّر النسخ — حدِّد النص وانسخه بنفسك.",
  "copy.aria": "انسخ {value}",
  "claim.title": "توجد بيانات محفوظة على هذا الجهاز",
  "claim.body":
    "قبل تسجيل دخولك كانت هناك {n} طلبات محفوظة على هذا الجهاز بدون حساب. هل هي لك — أتريد نقلها إلى حسابك؟",
  "claim.bodyCv":
    "قبل تسجيل دخولك كانت هناك {n} طلبات وسيرة ذاتية محفوظة على هذا الجهاز بدون حساب. هل هي لك — أتريد نقلها إلى حسابك؟",
  "claim.yes": "نعم، إنها لي — انقلها",
  "claim.no": "لا، اتركها خارج حسابي",
  "job.ad": "الإعلان ↗",
  "job.apply": "تقديم",
  "job.close": "إغلاق",
  "job.callable": "يمكن الاتصال",
  "search.onDateLabel": "اعرض الوظائف التي كانت متاحة في تاريخ معيّن (اختياري)",
  "search.onDateHelp":
    "اتركه فارغًا للوظائف المتاحة الآن. إذا اخترت تاريخًا تظهر أيضًا إعلانات أُزيلت منذ ذلك الحين.",
  "search.onDateClear": "اعرض الوظائف المتاحة الآن",
  "results.onDate":
    'يتم عرض الوظائف التي كانت متاحة في {date}. الإعلانات المعلَّمة بـ"مُزال" لم يعد التقديم عليها ممكنًا.',
  "job.archived": "إعلان مُزال",
  "job.published": "نُشر {date}",
  "job.deadline": "آخر موعد للتقديم {date}",
  "job.mentions": "يذكر {form}",
  // أسماء برامج الدعم تبقى بالسويدية — فهي الأسماء الرسمية التي يعرفها
  // صاحب العمل ومكتب العمل.
  "support.nystartsjobb": "nystartsjobb",
  "support.utvecklingsgarantin": "jobb- och utvecklingsgarantin",
  "support.introduktionsjobb": "introduktionsjobb",
  "support.lonebidrag": "lönebidrag",
  "support.stod": "anställningsstöd",
  "apply.callTitle": "اتصل بصاحب العمل مباشرة",
  "apply.call": "اتصل {phone}",
  "apply.supportNote":
    "يذكر صاحب العمل {forms} في نص الإعلان — اذكر ذلك عند التواصل.",

  "apply.openUrl": "افتح صفحة التقديم ↗",
  "apply.email": "أرسل الطلب عبر البريد الإلكتروني ({email})",
  "apply.instructions": "اطّلع على تعليمات التقديم في الإعلان ↗",
  "apply.letterLabel": "رسالة تعريفية (مخصّصة لهذه الوظيفة)",
  "apply.copyLetter": "انسخ الرسالة",
  "apply.copied": "تم النسخ ✓",
  "apply.resetLetter": "إعادة التعيين من الرسالة الأساسية",
  "apply.improveAi": "✨ تحسين بالذكاء الاصطناعي",
  "apply.improving": "جارٍ التحسين…",
  "apply.aiNoKey":
    "أضف مفتاح الذكاء الاصطناعي الخاص بك في الملف الشخصي لتحسين الرسالة (اختياري).",
  "ai.title": "رسائل بالذكاء الاصطناعي (اختياري)",
  "ai.body":
    "إذا أردت أن يصقل الذكاء الاصطناعي رسائلك، يمكنك لصق مفتاح Anthropic الخاص بك. يُحفظ محليًا في هذا المتصفح فقط، ويُرسل إلى Anthropic فقط عند النقر على «تحسين بالذكاء الاصطناعي»، ولا يُدرج أبدًا في تصدير بياناتك. بدون مفتاح تعمل الرسائل أيضًا — فهي مخصّصة لكل وظيفة.",
  "ai.keyLabel": "مفتاح Anthropic API",
  "ai.saved": "تم الحفظ ✓",
  "apply.noProfileTip":
    "نصيحة: املأ ملفك الشخصي ورسالتك الأساسية لتُخصَّص الرسالة لكل وظيفة.",
  "apply.sendWithCv": "أرسل الطلب مع السيرة الذاتية",
  "apply.quickSend": "أرسل الطلب",
  "apply.quickEdit": "عدّل الرسالة",
  "apply.sendConfirm":
    "سيُرسل إلى {email} مع إرفاق {fileName}. يصل رد صاحب العمل إلى {reply}، وستصلك نسخة إلى بريدك.",
  "apply.sendNow": "أرسل الآن",
  "apply.sendCancel": "إلغاء",
  "apply.sending": "جارٍ الإرسال…",
  "apply.cvAuto": "سيرتك الذاتية ({fileName}) تُرفق تلقائيًا عند الإرسال.",
  "notice.sentLogged": "أُرسل الطلب مع السيرة الذاتية وسُجّل.",
  "apply.cvReady":
    "سيتم تنزيل سيرتك الذاتية ({fileName}) عند النقر على رابط البريد — أرفقها بعد ذلك بمشبك الورق في الرسالة.",
  "apply.cvTip":
    "نصيحة: ارفع سيرتك الذاتية في الملف الشخصي لتكون جاهزة للإرفاق.",
  "apply.yourDetails": "بياناتك (انقر للنسخ)",
  "apply.copied1": "تم النسخ ✓",
  "field.birthYear": "سنة الميلاد",
  "apply.date": "التاريخ",
  "apply.employmentType": "نوع التوظيف",
  "apply.choose": "اختر…",
  "apply.ort": "المدينة",
  "apply.surveyAnswered": "أجبت على أسئلة الفرز",
  "apply.forReport": "لتقرير النشاط",
  "apply.log": "سجّل الطلب",
  "apply.downloadCv": "نزّل السيرة الذاتية",
  "apply.sentQuestion": "هل أرسلت الطلب إلى {employer}؟",
  "apply.sentYes": "نعم، سجّله",
  "apply.sentNotYet": "ليس بعد",
  "apply.mailAlt": "لم يفتح برنامج البريد؟ أرسل عبر",
  "apply.draftInGmail": "✉️ ضع مسودة في Gmail الخاص بي — مع السيرة الذاتية",
  "apply.drafting": "جارٍ إنشاء المسودة…",
  "apply.draftDoneCv":
    "تم! المسودة مع السيرة الذاتية في Gmail لديك ضمن المسودات — افتحها وراجعها وأرسلها.",
  "apply.draftDone":
    "تم! المسودة في Gmail لديك ضمن المسودات — افتحها وراجعها وأرسلها.",

  "employment.heltid": "دوام كامل",
  "employment.deltid": "دوام جزئي",
  "employment.timanstalld": "بالساعة",
  "survey.yes": "نعم",
  "survey.no": "لا",

  "consent.title": "الموافقة",
  "consent.body":
    "لحفظ ملفك الشخصي وسيرتك الذاتية وطلباتك، عليك الموافقة على أن يقوم Sökt بتخزين بياناتك الشخصية. بدون حساب، يُحفظ كل شيء محليًا في هذا المتصفح فقط. وإذا سجّلت الدخول، تتم مزامنة ملفك الشخصي وطلباتك وسيرتك الذاتية مع حسابك لدى Sökt، حتى تصل إليها من جميع أجهزتك. لا تتم مشاركة أي شيء مع أي شخص آخر، ويمكنك تصدير كل شيء أو حذفه في أي وقت.",
  "consent.checkbox": "أوافق على تخزين بياناتي محليًا.",
  "consent.continue": "متابعة",
  "profile.loading": "جارٍ التحميل…",

  "cv.title": "السيرة الذاتية",
  "cv.charsRead": "تمت قراءة {n} حرفًا",
  "cv.noText": "لم يُقرأ أي نص",
  "cv.download": "تنزيل",
  "cv.remove": "حذف السيرة الذاتية",
  "cv.empty": "ارفع سيرتك الذاتية بصيغة PDF لتكون جاهزة للإرفاق مع كل طلب.",
  "cv.uploadAria": "رفع السيرة الذاتية",
  "cv.reading": "جارٍ قراءة السيرة الذاتية…",

  "data.title": "بياناتك",
  "data.body":
    "خذ نسخة احتياطية من كل ما حفظته — الملف الشخصي والطلبات وعمليات البحث المحفوظة وسيرتك الذاتية — في ملف واحد. احفظه في مكان آمن: إذا مُسح المتصفح أو تعطّل هاتفك أو غيّرت الحاسوب يمكنك استعادته هنا. ويمكنك أيضًا حذف كل شيء.",
  "data.export": "تنزيل نسخة احتياطية",
  "data.import": "استعادة من نسخة احتياطية",
  "data.restoredApplications": "تمت إضافة {n} طلبًا.",
  "data.restoredCv": "تمت استعادة السيرة الذاتية.",
  "data.restoredDropped": "تعذّرت قراءة {n} صفًا وتم تخطيها.",
  "data.deleteConfirm": "نعم، احذف كل شيء",
  "data.cancel": "إلغاء",
  "data.delete": "حذف جميع البيانات",

  "profile.title": "الملف الشخصي",
  "field.firstName": "الاسم الأول",
  "field.lastName": "اسم العائلة",
  "field.email": "البريد الإلكتروني",
  "field.phone": "الهاتف",
  "field.address": "العنوان",
  "field.city": "المدينة",
  "profile.baseLetter": "رسالة تعريفية (النسخة الأساسية، تُعاد في كل طلب)",
  "profile.baseLetterPlaceholder":
    "اكتب رسالتك الأساسية مرة واحدة — سترافق كل طلب.",
  "profile.save": "حفظ الملف الشخصي",
  "profile.saved": "تم الحفظ ✓",
  "profile.emailDiffers":
    "تنبيه: هذا ليس العنوان الذي تسجّل الدخول به. ردود أصحاب العمل ونسخك تُرسل إلى هنا — تحقّق من الإملاء بدقة.",
  "profile.useAccountEmail": "استخدم {account}",

  "manual.add": "+ أضِف طلبًا قدّمته بنفسك",
  "manual.intro":
    "هل قدّمت على وظيفة خارج Sökt — في المكان، عبر الهاتف، من نصيحة أو من إعلان وجدته في مكان آخر؟ أضِفه هنا ليدخل في تقرير النشاط.",
  "manual.save": "احفظ الطلب",
  "manual.required": "املأ هذا الحقل",
  "apps.empty": "لا توجد طلبات مسجّلة بعد. ابحث عن وظائف وقدّم لتظهر هنا.",
  "apps.removeAria": "حذف الطلب: {title}",
  "apps.remove": "حذف",
  "apps.filterStatusLabel": "عرض",
  "apps.filterAll": "الكل",
  "apps.filterUnreported": "غير مُبلَّغة",
  "apps.filterReported": "مُبلَّغة",
  "apps.filterMonthLabel": "الشهر",
  "apps.filterAllMonths": "كل الأشهر",
  "apps.filterNone": "لا توجد طلبات تطابق التصفية.",
  "apps.filterReset": "عرض الكل",
  "reported.mark": "تحديد كمُبلَّغ عنه",
  "reported.unmark": "تم الإبلاغ ✓ (تراجع)",
  "reported.status": "تم الإبلاغ إلى مصلحة التوظيف {date}",
  "reported.markAria": "تحديد كمُبلَّغ عنه: {title}",
  "reported.unmarkAria": "تم الإبلاغ ✓ (تراجع): {title}",
  "notice.reportedMarked": "تم التحديد كمُبلَّغ عنه ✓",
  "notice.reportedAllMarked": "تم تحديد الكل كمُبلَّغ عنه ✓",
  "notice.reportedUnmarked": "أُزيلت العلامة.",

  "account.title": "حسابك",
  "account.signIn": "تسجيل الدخول",
  "account.signedIn": "حسابك",
  "account.intro":
    "لا تحتاج إلى حساب لاستخدام Sökt. بتسجيل الدخول يمكنك الوصول إلى طلباتك من أكثر من جهاز — إذا تعطّل الهاتف أو مُسح المتصفح أو كنت على حاسوب آخر. بلا كلمة مرور: نرسل لك رمزًا من ستة أرقام.",
  "account.sendCode": "أرسل الرمز",
  "account.sending": "جارٍ الإرسال…",
  "account.codeSent":
    "أرسلنا رمزًا من ستة أرقام إلى {email}. تحقّق من البريد غير المرغوب فيه إذا تأخر.",
  "account.codeLabel": "الرمز من البريد",
  "account.verifying": "جارٍ تسجيل الدخول…",
  "account.changeEmail": "تغيير البريد",
  "account.close": "إغلاق",
  "account.badEmail": "تحقّق من عنوان البريد.",
  "account.signedInAs": "مسجّل الدخول باسم {email}.",
  "account.syncExplained":
    "يُحفظ الآن ملفك الشخصي وطلباتك وسيرتك الذاتية هنا وفي حسابك معًا، فتراها على كل جهاز تسجّل الدخول منه.",
  "account.signOut": "تسجيل الخروج",
  "account.delete": "حذف حسابي",
  "account.deleteExplained":
    "عند حذف الحساب يختفي هو وكل ما فيه، فورًا ونهائيًا. بياناتك على هذا الجهاز لا تتأثر — تحذفها بشكل منفصل من صفحة الملف الشخصي.",
  "account.deleteConfirm": "نعم، احذف الحساب",
  "account.optional": "كل شيء يعمل بنفس الجودة بدون حساب.",
  "account.syncing": "جارٍ المزامنة…",
  "account.synced": "تمت المزامنة ✓",
  "account.syncFailed":
    "تعذّرت المزامنة الآن. بياناتك محفوظة على هذا الجهاز وستُزامن لاحقًا.",
  "save.failedTitle": "تعذّر الحفظ على هذا الجهاز",
  "save.failedBody":
    "آخر تغيير ظاهر على الشاشة لكن لم يُحفظ — قد تكون الذاكرة ممتلئة. نزّل نسخة احتياطية من صفحة الملف الشخصي قبل إغلاق التطبيق.",

  "report.intro":
    "يُبنى التقرير مباشرة من طلباتك المسجّلة. راجعه وأدخِل البيانات في صفحاتك لدى مصلحة التوظيف — لا يرسل Sökt أي شيء نيابةً عنك.",
  "report.from": "من",
  "report.to": "إلى",
  "report.copy": "نسخ كنص",
  "report.copied": "تم النسخ ✓",
  "report.downloadCsv": "تنزيل CSV",
  "report.downloadPdf": "تنزيل PDF",
  "report.emptyPeriod": "لا توجد طلبات في الفترة المحددة.",
  "report.markAll": "تحديد كل الطلبات الـ {n} في الفترة كمُبلَّغ عنها",
  "report.markOne": "تحديد الطلب الوحيد في الفترة كمُبلَّغ عنه",
  "report.onlyUnreported": "عرض غير المُبلَّغ عنها فقط",
  "report.hiddenReported": "{n} طلبات مُبلَّغ عنها مخفية.",
  "report.hiddenReportedOne": "طلب واحد مُبلَّغ عنه مخفي.",
  "report.allReportedNothing":
    "كل الطلبات في الفترة مُبلَّغ عنها بالفعل — لا شيء للعرض.",
  "report.deadline": "سلّم التقرير في صفحاتك قبل يوم 14 — بقي {n} يومًا.",
  "report.deadlineLastDay": "اليوم هو آخر يوم لتسليم التقرير في صفحاتك.",

  "storage.brokenTitle": "تعذّرت قراءة بياناتك المحفوظة",
  "storage.brokenBody":
    "بدأ التطبيق فارغًا، لكن لم يُحذف شيء — بياناتك القديمة محفوظة كنسخة احتياطية. نزّلها واعرضها على مرشدك.",
  "storage.downloadBackup": "تنزيل النسخة الاحتياطية",

  "table.jobTitle": "المسمى الوظيفي",
  "table.employer": "صاحب العمل",
  "table.employmentType": "نوع التوظيف",
  "table.date": "التاريخ",
  "table.survey": "أسئلة الفرز",
  "table.ort": "المدينة",
  "table.link": "الرابط",
  "table.reported": "الإبلاغ",
};

const so: Dict = {
  tagline:
    "Raadi shaqo, codso si degdeg ah — warbixinta dhaqdhaqaaqa ayaa is-dhisaysa.",
  "lang.aria": "Dooro luqadda",
  "tab.jobb": "Shaqooyin",
  "tab.profil": "Astaanta",
  "tab.ansokningar": "Codsiyada",
  "tab.rapport": "Warbixin",
  "tab.oversikt": "Guudmar",
  "overview.intro":
    "Guudmar aad la dhignaan karto lataliyahaaga. Waxaa laga dhisay codsiyadaada la diiwaan geliyay ee muddada.",
  "overview.total": "Codsiyada muddada",
  "overview.survey": "Kuwa su’aalaha xulashada laga jawaabay",
  "overview.byType": "Nooca shaqada",
  "overview.byMunicipality": "Magaalada",
  "overview.byWeek": "Toddobaadka",
  "overview.empty":
    "Weli ma jiraan codsiyo muddada. Raadi shaqo oo codso si guudmarku u buuxsamo.",
  "footer.pre": "Xayeysiisyada shaqada waxay ka yimaadeen",
  "footer.link": "JobTech-API ee Xafiiska Shaqada",
  "footer.post": "(Platsbanken), xogta oo hoos timaada shatiga CC-BY-SA.",

  "search.qPlaceholder": "Xirfad ama eray raadin, tusaale nadiifiye",
  "search.qSuggestions": "Soo jeedinta xirfadaha",
  "search.ortLabel": "Magaalada",
  "search.ortPlaceholder": "Dhammaan magaalooyinka — qor magaalo ama gobol",
  "search.ortPlaceholderMore": "Ku dar magaalooyin ama gobollo kale",
  "search.ortClearAria": "Tirtir magaalooyinka la doortay",
  "search.ortChosenLabel": "Magaalooyinka la doortay",
  "search.ortRemoveAria": "Ka saar magaalada: {name}",
  "search.ortRegionBadge": "gobolka oo dhan",
  "search.ortNoMatch": "Ma jiro magaalo u dhiganta",
  "search.allExtent": "Dhammaan noocyada waqtiga",
  "search.submit": "Raadi shaqo",
  "search.searching": "Waa la raadinayaa…",
  "search.hint": "Ku bilow inaad qorto shaqo, tusaale ahaan nadiifiye.",
  "filter.simpleApply":
    "Kaliya codsi fudud (magac, CV iyo warqad ayaa ku filan)",
  "filter.simpleApplyCount":
    "Kaliya codsi fudud — {shown} ka mid ah {fetched} shaqo",
  "filter.callable":
    "Waa la wici karaa (lambar telefoon ayaa xayeysiiska ku jira)",
  "filter.callableCount":
    "Waa la wici karaa — {shown} ka mid ah {fetched} shaqo",
  "filter.support": "Wuxuu sheegayaa kaalmo shaqo (nystartsjobb iwm)",
  "filter.supportCount":
    "Wuxuu sheegayaa kaalmo shaqo — {shown} ka mid ah {fetched} shaqo",
  "filter.openForAll":
    "Öppen för alla — shaqo-bixiyuhu wuxuu eegayaa kartidaada, ma aha duruufahaaga",
  "filters.more": "Filtaro dheeraad ah",
  "filters.moreActive": "Filtaro dheeraad ah ({n} shid)",
  "filters.hide": "Qari filtarada dheeraadka ah",
  "search.didYouMean": "Ma waxaad ula jeeday {name}?",
  "results.count": "{total} xayeysiis ayaa la helay, waxaa la tusayaa {shown}.",
  "results.loadMore": "Tus shaqooyin dheeraad ah ({n} ka hadhay)",
  "results.loadingMore": "Shaqooyin dheeraad ah waa la soo dejinayaa…",
  "results.simpleCount":
    "{shown} shaqo oo codsi fudud leh. Wadarta guud waa {total} xayeysiis.",
  "results.showAllChannels": "Tus dhammaan siyaabaha codsiga ({n} shaqo)",
  "freshness.now": "Waa la soo helay hadda.",
  "freshness.minutes": "Waa la soo helay {n} daqiiqo ka hor.",
  "freshness.hours": "Waa la soo helay {n} saac ka hor.",
  "results.newSince": "{n} cusub tan iyo markii ugu dambaysay ee aad raadisay.",
  "results.newSinceNone":
    "Wax cusub ma jiraan tan iyo markii ugu dambaysay ee aad raadisay.",
  "results.none":
    "Ma jiraan xayeysiisyo ku habboon. Isku day xirfad kale ama magaalo kale.",
  "results.noneSimple":
    "Midna ka mid ah {fetched} shaqo laguma codsan karo magac, CV iyo warqad oo keliya — shaqo bixiyayaashu waxay dalbanayaan wax ka badan.",
  "results.noneFiltered":
    "Midna ka mid ah {fetched} shaqo lama waafaqsana filtarada aad dooratay.",
  "results.clearFilters": "Tus dhammaan {n} shaqo",
  "external.show": "Tus {n} shaqo oo ka yimid bogag kale",
  "external.hide": "Qari shaqooyinka bogagga kale",
  "external.note":
    "Xayeysiisyadan waxay ka yimaadeen bogag shaqo oo kale (iyada oo loo marayo xogta furan ee Xafiiska Shaqada), codsigana wuxuu ku dhacaa foom boggooda — kuma jiraan codsiga fudud.",
  "savedSearch.title": "Raadintaadii — taabo si aad mar kale u raadiso",
  "savedSearch.removeAria": "Tirtir raadinta la kaydiyay: {name}",
  "job.alreadyApplied": "✓ Waad codsatay {date}",
  "apply.duplicate":
    "Horey ayaad u diiwaan gelisay codsi shaqadan {date}. Codsiyo isku mid ah warbixinta waa la su’aali karaa — kaliya diiwaan geli haddii aad dhab ahaan mar labaad codsatay.",
  "notice.logged":
    "Codsiga waa la diiwaan geliyay ✓ Wuxuu ku jiri doonaa warbixinta.",
  "notice.removed": "Codsiga waa la tirtiray.",
  "notice.undo": "Ka noqo",
  "notice.undone": "Waa laga noqday.",
  "copy.failed":
    "Nuqul lama samayn karin — dooro qoraalka oo adigu nuqul samee.",
  "copy.aria": "Koobi garee {value}",
  "claim.title": "Qalabkan waxaa ku kaydsan xog",
  "claim.body":
    "Ka hor intaadan gelin waxaa qalabkan ku kaydsanaa {n} codsi, akoon la'aan. Ma kuwaagii baa — ma rabtaa in aad akoonkaaga u soo guuriso?",
  "claim.bodyCv":
    "Ka hor intaadan gelin waxaa qalabkan ku kaydsanaa {n} codsi iyo CV, akoon la'aan. Ma kuwaagii baa — ma rabtaa in aad akoonkaaga u soo guuriso?",
  "claim.yes": "Haa, waa kuwaygii — soo guuri",
  "claim.no": "Maya, ka dhig akoonkayga dibaddiisa",
  "job.ad": "Xayeysiis ↗",
  "job.apply": "Codso",
  "job.close": "Xir",
  "job.callable": "Waa la wici karaa",
  "search.onDateLabel":
    "Tus shaqooyinkii taariikh gaar ah la heli jiray (ikhtiyaari)",
  "search.onDateHelp":
    "Ka tag madhan shaqooyinka hadda bannaan. Haddii aad taariikh dooratid waxaa sidoo kale muuqday xayeysiisyo tan iyo markaas la saaray.",
  "search.onDateClear": "Tus shaqooyinka hadda bannaan",
  "results.onDate":
    'Waxaa la tusayaa shaqooyinkii bannaanaa {date}. Xayeysiisyada lagu calaamadeeyay "La saaray" lama codsan karo.',
  "job.archived": "Xayeysiis la saaray",
  "job.published": "La xayeysiiyay {date}",
  "job.deadline": "Codso ugu dambeyn {date}",
  "job.mentions": "wuxuu sheegayaa {form}",
  // Magacyada barnaamijyada kaalmada waxay ku hadhayaan af-iswiidhish —
  // waa magacyada rasmiga ah ee shaqo-bixiyaha iyo AF ay isticmaalaan.
  "support.nystartsjobb": "nystartsjobb",
  "support.utvecklingsgarantin": "jobb- och utvecklingsgarantin",
  "support.introduktionsjobb": "introduktionsjobb",
  "support.lonebidrag": "lönebidrag",
  "support.stod": "anställningsstöd",
  "apply.callTitle": "Toos ugu wac shaqo-bixiyaha",
  "apply.call": "Wac {phone}",
  "apply.supportNote":
    "Shaqo-bixiyuhu wuxuu qoraalka xayeysiiska ku sheegay {forms} — sheeg markaad la xiriirto.",

  "apply.openUrl": "Fur bogga codsiga ↗",
  "apply.email": "Ku dir codsiga iimayl ({email})",
  "apply.instructions": "Ka eeg tilmaamaha codsiga xayeysiiska ↗",
  "apply.letterLabel": "Warqad shaqsiyeed (loo habeeyay shaqadan)",
  "apply.copyLetter": "Nuqul warqadda",
  "apply.copied": "La nuqulay ✓",
  "apply.resetLetter": "Ka soo celi warqadda aasaasiga ah",
  "apply.improveAi": "✨ Ku wanaajii AI",
  "apply.improving": "Waa la wanaajinayaa…",
  "apply.aiNoKey":
    "Ku dar furahaaga AI qaybta Astaanta si aad warqadda ugu wanaajiso AI (ikhtiyaari).",
  "ai.title": "Warqado AI (ikhtiyaari)",
  "ai.body":
    "Haddii aad rabto AI inuu warqadahaaga wanaajiyo, waxaad ku dhejin kartaa furahaaga Anthropic. Waxaa lagu kaydiyaa browserkan oo keliya, waxaa loo diraa Anthropic kaliya markaad gujiso “Ku wanaajii AI”, marnaba llooma daro soo dejinta xogtaada. Furaha la’aantiis warqaduhu way shaqeeyaan — waxaa loo habeeyaa shaqo kasta.",
  "ai.keyLabel": "Furaha Anthropic API",
  "ai.saved": "La kaydiyay ✓",
  "apply.noProfileTip":
    "Talo: buuxi astaantaada iyo warqaddaada aasaasiga ah si warqaddu ugu habboonaato shaqo kasta.",
  "apply.sendWithCv": "Dir codsiga oo CV-gu ku lifaaqan yahay",
  "apply.quickSend": "Dir codsiga",
  "apply.quickEdit": "Beddel warqadda",
  "apply.sendConfirm":
    "Waxaa loo dirayaa {email} iyadoo {fileName} ku lifaaqan yahay. Jawaabta shaqo-bixiyuhu waxay tagtaa {reply}, adigana nuqul ayaa kuugu imanaya emailkaaga.",
  "apply.sendNow": "Hadda dir",
  "apply.sendCancel": "Jooji",
  "apply.sending": "Waa la dirayaa…",
  "apply.cvAuto":
    "CV-gaaga ({fileName}) si toos ah ayaa loogu lifaaqayaa marka aad dirto.",
  "notice.sentLogged":
    "Codsiga waa la diray oo CV-gu ku lifaaqan yahay, waana la diiwaangeliyay.",
  "apply.cvReady":
    "CV-gaaga ({fileName}) waa la soo dejin doonaa markaad gujiso xiriirka emailka — kadib ku lifaaq biinka warqadda ee emailka.",
  "apply.cvTip":
    "Talo: soo geli CV-gaaga qaybta Astaanta si aad diyaar ugu haysato.",
  "apply.yourDetails": "Xogtaada (guji si aad u nuqusho)",
  "apply.copied1": "La nuqulay ✓",
  "field.birthYear": "Sanadka dhalashada",
  "apply.date": "Taariikhda",
  "apply.employmentType": "Nooca shaqada",
  "apply.choose": "Dooro…",
  "apply.ort": "Magaalada",
  "apply.surveyAnswered": "Waan ka jawaabay su’aalaha xulashada",
  "apply.forReport": "Loogu talagalay warbixinta dhaqdhaqaaqa",
  "apply.log": "Diiwaan geli codsiga",
  "apply.downloadCv": "Soo deji CV-ga",
  "apply.sentQuestion": "Ma u dirtay codsiga {employer}?",
  "apply.sentYes": "Haa, diiwaan geli",
  "apply.sentNotYet": "Weli maya",
  "apply.mailAlt": "Barnaamijka boostadu ma furmin? Ku dir",
  "apply.draftInGmail":
    "✉️ Qabyo ku samee Gmail-kayga — CV-ga waa lagu lifaaqayaa",
  "apply.drafting": "Qabyada waa la samaynayaa…",
  "apply.draftDoneCv":
    "Dhammaad! Qabyada iyo CV-gu waxay ku jiraan Gmail-kaaga qaybta Qabyada — fur, eeg oo dir.",
  "apply.draftDone":
    "Dhammaad! Qabyadu waxay ku jirtaa Gmail-kaaga qaybta Qabyada — fur, eeg oo dir.",

  "employment.heltid": "Waqti buuxa",
  "employment.deltid": "Waqti dhiman",
  "employment.timanstalld": "Saacad",
  "survey.yes": "Haa",
  "survey.no": "Maya",

  "consent.title": "Oggolaansho",
  "consent.body":
    "Si aad u kaydiso astaantaada, CV-gaaga iyo codsiyadaada, waa inaad oggolaato in Sökt uu kaydiyo xogtaada shakhsiyeed. Haddii aadan lahayn akoon, wax walba waxaa lagu kaydiyaa oo keliya browserkan gudihiisa. Haddii aad gasho, astaantaada, codsiyadaada iyo CV-gaaga waxaa lagu kaydiyaa akoonkaaga Sökt, si aad uga hesho dhammaan qalabkaaga. Waxba lama wadaago qof kale, waqti kastana waad soo dejin kartaa ama tirtiri kartaa wax walba.",
  "consent.checkbox":
    "Waan oggolahay in xogtayda lagu kaydiyo browserka gudihiisa.",
  "consent.continue": "Sii wad",
  "profile.loading": "Waa soo dhacayaa…",

  "cv.title": "CV",
  "cv.charsRead": "{n} xaraf ayaa la akhriyay",
  "cv.noText": "wax qoraal ah lama akhriyin",
  "cv.download": "Soo deji",
  "cv.remove": "Tirtir CV-ga",
  "cv.empty":
    "Soo geli CV-gaaga oo PDF ah si aad diyaar ugu haysato codsi kasta.",
  "cv.uploadAria": "Soo geli CV",
  "cv.reading": "CV-ga waa la akhrinayaa…",

  "data.title": "Xogtaada",
  "data.body":
    "Qaado nuqul kayd ah oo ka mid ah wax walba oo aad kaydisay — astaanta, codsiyada, raadinta la kaydiyay iyo CV-gaaga — hal fayl. Meel ammaan ah dhig: haddii browserka la nadiifiyo, taleefanku jabo ama aad kombuyuutar beddesho halkan ayaad ku soo celin kartaa. Sidoo kale wax walba waad tirtiri kartaa.",
  "data.export": "Soo deji nuqulka kaydka",
  "data.import": "Ka soo celi nuqulka",
  "data.restoredApplications": "{n} codsi ayaa lagu daray.",
  "data.restoredCv": "CV-ga waa la soo celiyay.",
  "data.restoredDropped": "{n} saf lama akhrin karin waana laga booday.",
  "data.deleteConfirm": "Haa, tirtir wax walba",
  "data.cancel": "Jooji",
  "data.delete": "Tirtir dhammaan xogta",

  "profile.title": "Astaanta",
  "field.firstName": "Magaca hore",
  "field.lastName": "Magaca dambe",
  "field.email": "Iimayl",
  "field.phone": "Telefoon",
  "field.address": "Cinwaan",
  "field.city": "Magaalada",
  "profile.baseLetter":
    "Warqad shaqsiyeed (nooca aasaasiga ah, dib loo isticmaalo codsi kasta)",
  "profile.baseLetterPlaceholder":
    "Hal mar qor warqaddaada aasaasiga ah — waxay raacaysaa codsi kasta.",
  "profile.save": "Kaydi astaanta",
  "profile.saved": "La kaydiyay ✓",
  "profile.emailDiffers":
    "Digniin: kan ma aha cinwaanka aad ku gasho. Jawaabaha shaqo-bixiyayaasha iyo nuqulladaadu halkan ayay yimaadaan — si taxaddar leh u hubi higgaadda.",
  "profile.useAccountEmail": "Isticmaal {account}",

  "manual.add": "+ Ku dar codsi aad adigu samaysay",
  "manual.intro":
    "Ma waxaad shaqo ka codsatay Sökt dibaddiisa — goobta, telefoonka, talo lagu siiyay ama xayeysiis meel kale ka helay? Halkan ku dar si uu ugu jiro warbixinta dhaqdhaqaaqa.",
  "manual.save": "Kaydi codsiga",
  "manual.required": "Buuxi tan",
  "apps.empty":
    "Weli ma jiraan codsiyo la diiwaan geliyay. Raadi shaqo oo codso si ay halkan uga muuqdaan.",
  "apps.removeAria": "Tirtir codsiga: {title}",
  "apps.remove": "Tirtir",
  "apps.filterStatusLabel": "Muuji",
  "apps.filterAll": "Dhammaan",
  "apps.filterUnreported": "Aan la sheegin",
  "apps.filterReported": "La sheegay",
  "apps.filterMonthLabel": "Bil",
  "apps.filterAllMonths": "Dhammaan bilaha",
  "apps.filterNone": "Ma jiraan codsiyo shaandhada ku haboon.",
  "apps.filterReset": "Muuji dhammaan",
  "reported.mark": "Calaamadi inay la soo sheegay",
  "reported.unmark": "La soo sheegay ✓ (ka noqo)",
  "reported.status": "La soo sheegay Arbetsförmedlingen {date}",
  "reported.markAria": "Calaamadi inay la soo sheegay: {title}",
  "reported.unmarkAria": "La soo sheegay ✓ (ka noqo): {title}",
  "notice.reportedMarked": "Waa la calaamadeeyay inay la soo sheegay ✓",
  "notice.reportedAllMarked": "Dhammaan waa la calaamadeeyay inay la soo sheegay ✓",
  "notice.reportedUnmarked": "Calaamadda waa laga saaray.",

  "account.title": "Akoonkaaga",
  "account.signIn": "Gal",
  "account.signedIn": "Akoonkaaga",
  "account.intro":
    "Uma baahnid akoon si aad u isticmaasho Sökt. Haddii aad gasho waxaad codsiyadaada ka arki kartaa qalab kasta — haddii taleefanku jabo, browserka la nadiifiyo ama aad kombuyuutar kale fadhido. Furaha sirta ah ma jiro: waxaan kuu soo dirnaa kood lix god ah.",
  "account.sendCode": "Soo dir koodka",
  "account.sending": "Waa la dirayaa…",
  "account.codeSent":
    "Waxaan kood lix god ah u dirnay {email}. Hubi qashinka boostada haddii uu daaho.",
  "account.codeLabel": "Koodka emailka",
  "account.verifying": "Waa la galayaa…",
  "account.changeEmail": "Beddel emailka",
  "account.close": "Xir",
  "account.badEmail": "Hubi cinwaanka emailka.",
  "account.signedInAs": "Waxaad u gashay {email}.",
  "account.syncExplained":
    "Astaantaada, codsiyadaada iyo CV-gaaga hadda waxay ku kaydsan yihiin halkan iyo akoonkaaga labadaba, sidaas darteed waad ka arki doontaa qalab kasta oo aad ka gasho.",
  "account.signOut": "Ka bax",
  "account.delete": "Tirtir akoonkayga",
  "account.deleteExplained":
    "Haddii aad akoonka tirtirto wuu baaba'ayaa isaga iyo wax kasta oo ku jira, isla markiiba oo weligiis. Xogtaada qalabkan kuma taabanayo — taas si gooni ah ayaad uga tirtirtaa bogga Astaanta.",
  "account.deleteConfirm": "Haa, tirtir akoonka",
  "account.optional": "Wax walba si siman ayey u shaqeeyaan akoon la'aan.",
  "account.syncing": "Waa la isku dhaafinayaa…",
  "account.synced": "La isku dhaafiyay ✓",
  "account.syncFailed":
    "Hadda lama isku dhaafin karin. Xogtaadu waxay ku jirtaa qalabkan waana la isku dhaafin doonaa markay suurtogal noqoto.",
  "save.failedTitle": "Lagama kaydin karin qalabkan",
  "save.failedBody":
    "Beddelkaagii ugu dambeeyay wuu muuqdaa laakiin lama kaydin — kaydku wuu buuxsami karaa. Ka soo deji nuqul kayd ah bogga Astaanta ka hor inta aadan xirin.",

  "report.intro":
    "Warbixinta waxaa toos looga dhisaa codsiyadaada la diiwaan geliyay. Dib u eeg oo gali xogta boggaaga Xafiiska Shaqada — Sökt waxba kuuma diro adiga.",
  "report.from": "Laga bilaabo",
  "report.to": "Ilaa",
  "report.copy": "Nuqul qoraal ahaan",
  "report.copied": "La nuqulay ✓",
  "report.downloadCsv": "Soo deji CSV",
  "report.downloadPdf": "Soo deji PDF",
  "report.emptyPeriod": "Ma jiraan codsiyo muddada la doortay.",
  "report.markAll": "Calaamadi dhammaan {n} ee muddada inay la soo sheegay",
  "report.markOne": "Calaamadi codsiga muddada inuu la soo sheegay",
  "report.onlyUnreported": "Muuji kuwa aan la soo sheegin oo keliya",
  "report.hiddenReported": "{n} codsi oo hore loo soo sheegay ayaa la qariyay.",
  "report.hiddenReportedOne": "1 codsi oo hore loo soo sheegay ayaa la qariyay.",
  "report.allReportedNothing":
    "Dhammaan codsiyada muddadan horay ayaa loo soo sheegay — wax lagu muujiyo ma jiro.",
  "report.deadline":
    "Warbixinta gudbi Mina sidor ka hor 14-ka — {n} maalmood ayaa haray.",
  "report.deadlineLastDay":
    "Maanta waa maalintii ugu dambaysay ee aad Mina sidor ku gudbin karto warbixinta.",

  "storage.brokenTitle": "Ma aan akhrisan karin xogtaadii la kaydiyay",
  "storage.brokenBody":
    "Barnaamijku wuxuu ku bilaabmay madhan, laakiin waxba lama tirtirin — xogtaadii hore waa la hayaa nuqul ahaan. Soo deji oo tus lataliyahaaga.",
  "storage.downloadBackup": "Soo deji nuqulka",

  "table.jobTitle": "Cinwaanka shaqada",
  "table.employer": "Shaqo bixiyaha",
  "table.employmentType": "Nooca shaqada",
  "table.date": "Taariikhda",
  "table.survey": "Su’aalaha xulashada",
  "table.ort": "Magaalada",
  "table.link": "Xiriiriye",
  "table.reported": "Soo sheegid",
};

// Exported for the parity test: every key must exist in every language, so a
// new feature can never ship Swedish-only by accident.
export const DICTS: Record<Lang, Dict> = { sv, ar, so };

export function translate(
  lang: Lang,
  key: string,
  params?: Record<string, string | number>,
): string {
  const template = DICTS[lang][key] ?? sv[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}

export function uiEmploymentTypeLabel(
  lang: Lang,
  type: EmploymentType,
): string {
  return translate(lang, `employment.${type}`);
}

export function uiSurveyLabel(lang: Lang, answered: boolean): string {
  return translate(lang, answered ? "survey.yes" : "survey.no");
}
