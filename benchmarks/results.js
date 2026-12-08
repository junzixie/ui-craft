window.UI_CRAFT_BENCHMARKS = [
    {
        "id":  "saas",
        "title":  "SaaS 边缘监控后台（L2 存量翻新）",
        "desc":  "去掉 AI 紫蓝渐变横幅、彩底图标圆圈与套娃边框，首屏直入等宽对齐数据表",
        "beforeEntry":  "benchmarks/saas-before.html",
        "afterEntry":  "benchmarks/saas-after.html",
        "beforeImg":  "benchmarks/saas-before.png",
        "afterImg":  "benchmarks/saas-after.png",
        "beforeIssues":  5,
        "afterIssues":  0,
        "beforeRules":  [
                            "tinyText",
                            "excessiveBordersOrShadows",
                            "aiStatusSlop",
                            "heavyDisplayNum",
                            "heavyWeightOveruse"
                        ],
        "afterRules":  [

                       ],
        "resolvedRules":  [
                              "desktop:tinyText",
                              "desktop:excessiveBordersOrShadows",
                              "desktop:aiStatusSlop",
                              "desktop:heavyDisplayNum",
                              "desktop:heavyWeightOveruse"
                          ],
        "runtimeErrors":  0
    },
    {
        "id":  "landing",
        "title":  "AI 写作工具落地页（v2.0 艺术世界观）",
        "desc":  "摆脱紫粉发光胶囊与均分三列空话，改用宣纸版画世界观与输入→结果切片",
        "beforeEntry":  "benchmarks/landing-before.html",
        "afterEntry":  "benchmarks/landing-after.html",
        "beforeImg":  "benchmarks/landing-before.png",
        "afterImg":  "benchmarks/landing-after.png",
        "beforeIssues":  6,
        "afterIssues":  0,
        "beforeRules":  [
                            "tinyText",
                            "tightLineHeight",
                            "excessiveBordersOrShadows",
                            "aiStatusSlop",
                            "heavyWeightOveruse",
                            "bilingualLeakage"
                        ],
        "afterRules":  [

                       ],
        "resolvedRules":  [
                              "desktop:tinyText",
                              "desktop:tightLineHeight",
                              "desktop:excessiveBordersOrShadows",
                              "desktop:aiStatusSlop",
                              "desktop:heavyWeightOveruse",
                              "desktop:bilingualLeakage"
                          ],
        "runtimeErrors":  0
    },
    {
        "id":  "docs",
        "title":  "中文开发接入文档（中文字重与行高治理）",
        "desc":  "清掉紧行高 1.15、正文全粗体与中英混杂套话，恢复编辑级阅读呼吸感",
        "beforeEntry":  "benchmarks/docs-before.html",
        "afterEntry":  "benchmarks/docs-after.html",
        "beforeImg":  "benchmarks/docs-before.png",
        "afterImg":  "benchmarks/docs-after.png",
        "beforeIssues":  6,
        "afterIssues":  0,
        "beforeRules":  [
                            "lowContrast",
                            "tinyText",
                            "excessiveBordersOrShadows",
                            "aiStatusSlop",
                            "heavyWeightOveruse",
                            "bilingualLeakage"
                        ],
        "afterRules":  [

                       ],
        "resolvedRules":  [
                              "desktop:lowContrast",
                              "desktop:tinyText",
                              "desktop:excessiveBordersOrShadows",
                              "desktop:aiStatusSlop",
                              "desktop:heavyWeightOveruse",
                              "desktop:bilingualLeakage"
                          ],
        "runtimeErrors":  0
    }
];
