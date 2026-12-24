/*
 * ===============================================================
 *  Works 板块的数据文件：只需编辑这个文件，首页会自动更新
 * ===============================================================
 *
 *  - academic: 学术工作（论文、报告、海报、专利……）
 *  - dev:      开发项目
 *
 *  每一条是一个 { ... }，条目之间用逗号分隔。
 *  除了 title 以外，所有字段都可以省略，不填就不显示。
 *
 *  字段说明：
 *    title   标题（必填）
 *    url     点击标题跳转的链接（可选）
 *    meta    标题下方的灰色小字，比如作者、期刊/会议、技术栈（可选）
 *    year    年份，显示在右侧（可选）
 *    desc    一两句简介（可选）
 *    image   缩略图路径，建议放在 assets/works/ 下，
 *            如 "assets/works/my-paper.png"；也可以是完整网址（可选）
 *    tags    标签数组，如 ["HRTEM", "Python"]（可选）
 *    links   额外链接数组，每个是 { label: "文字", url: "地址" }（可选）
 *
 *  条目按你写的顺序显示，通常把最新的放在最上面。
 *
 *  ------------------- 复制下面的模板来添加 -------------------
 *
 *  {
 *    title: "论文或项目标题",
 *    url: "https://doi.org/xxxx",
 *    meta: "C. Wu, A. Author · Journal Name",
 *    year: 2026,
 *    desc: "一句话介绍。",
 *    image: "assets/works/example.png",
 *    tags: ["Tag1", "Tag2"],
 *    links: [
 *      { label: "PDF",  url: "https://..." },
 *      { label: "Code", url: "https://github.com/ChanglinWu/..." },
 *    ],
 *  },
 *
 * ===============================================================
 */

window.WORKS = {
  academic: [
    // 在这里添加学术工作
  ],

  dev: [
    // 在这里添加开发项目
    {
      title: "YaMa",
      url: "/yama/",
      meta: "macOS app · Apple silicon",
      year: 2026,
      desc: "AI players run by a local model play Werewolf on your own Mac. Watch, or take a seat. Public test until 23 January 2027.",
      tags: ["macOS", "LLM", "Game"],
      links: [
        { label: "Guide", url: "/yama/guide.html" },
      ],
    },
  ],
};
