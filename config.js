// What the club sets. Leave a value null until it is decided: the site then says «يُعلن قريبًا».
window.COMP = {
  name: null,                 // the competition's name, if it has one
  date: null,                 // "YYYY-MM-DD"
  place: null,                // e.g. "مبنى ... ، جامعة قطر"
  tracks: ["لجنة للطلاب", "لجنة للطالبات"],
  // The committee's text: linked, not copied (its copyright page forbids copying without the publisher's written permission).
  text: { name: "متن الأربعين النووية مع زيادات الحافظ ابن رجب عليها، تحقيق خالد بن ضاهر الشافعي، طبعة خاصة لوزارة الأوقاف والشؤون الإسلامية بدولة قطر",
          url: "https://islam.gov.qa/cdn/projects/muhadeth/material/nawawi40.pdf" },
  organizer: "لجنة الموارد البشرية",
  // The competition's levels (fixed by the committee): the first 10, 30 or 50 hadith of the committee's edition.
  levels: [{ n: 10, name: "المستوى الأول" }, { n: 30, name: "المستوى الثاني" }, { n: 50, name: "المستوى الثالث" }],
  rules: [],                  // lines of the committee's rules, in فصحى
  prizes: null,               // one line, or null
  sessions: [],               // practice sessions: { day: "الأحد", time: "12:30", place: "...", track: "للطلاب" }
};
