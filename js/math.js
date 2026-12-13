"use strict";

// ===================================
// MY STUDY 数学問題生成・一括採点
// 対応：数学Ⅰ・数学Aの全単元
// ===================================

let mathCurrentQuestions = [];
let mathStartedAt = null;
let mathLastSettings = null;
let mathReviewMode = false;
let mathSpacedReviewMode = false;
let mathSpacedReviewId = null;
let mathReviewDescription = "";
let mathActiveQuestionIndex = null;
let mathActiveQuestionStartedAt = null;
let mathPausedQuestionIndex = null;
let mathTimerDisplayInterval = null;

function getMathTotalAnswerMilliseconds() {
  return mathCurrentQuestions.reduce((total, question) =>
    total + (question.answerDurationMs || 0), 0
  ) + (mathActiveQuestionIndex !== null && mathActiveQuestionStartedAt !== null
    ? Date.now() - mathActiveQuestionStartedAt
    : 0);
}

function updateMathTimerDisplay() {
  const display = document.getElementById("math-elapsed-time");
  if (!display) return;
  const seconds = Math.floor(getMathTotalAnswerMilliseconds() / 1000);
  const minutes = Math.floor(seconds / 60);
  display.textContent = mathActiveQuestionIndex === null
    ? `解答時間：${minutes}分${seconds % 60}秒`
    : `計測中｜合計 ${minutes}分${seconds % 60}秒`;
}

function pauseMathQuestionTimer() {
  if (mathActiveQuestionIndex === null || mathActiveQuestionStartedAt === null) return;
  const question = mathCurrentQuestions[mathActiveQuestionIndex];
  if (question) {
    question.answerDurationMs = (question.answerDurationMs || 0) +
      (Date.now() - mathActiveQuestionStartedAt);
  }
  mathPausedQuestionIndex = mathActiveQuestionIndex;
  mathActiveQuestionIndex = null;
  mathActiveQuestionStartedAt = null;
  updateMathTimerDisplay();
}

function resumeMathQuestionTimer() {
  if (mathPausedQuestionIndex === null) return;
  const index = mathPausedQuestionIndex;
  mathPausedQuestionIndex = null;
  const input = document.querySelector(`#math-question-list input[data-index="${index}"]`);
  if (input) {
    input.focus();
    if (mathActiveQuestionIndex !== index) startMathQuestionTimer(index);
  } else {
    startMathQuestionTimer(index);
  }
}

function stopMathQuestionTimer() {
  pauseMathQuestionTimer();
  mathPausedQuestionIndex = null;
  if (mathTimerDisplayInterval !== null) {
    clearInterval(mathTimerDisplayInterval);
    mathTimerDisplayInterval = null;
  }
}

function startMathQuestionTimer(index) {
  if (mathActiveQuestionIndex !== null) pauseMathQuestionTimer();
  mathPausedQuestionIndex = null;
  mathActiveQuestionIndex = index;
  mathActiveQuestionStartedAt = Date.now();
  updateMathTimerDisplay();
}

const mathRandomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

function mathShuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function mathGcd(a, b) {
  while (b !== 0) [a, b] = [b, a % b];
  return Math.abs(a);
}

function mathFraction(numerator, denominator) {
  const sign = denominator < 0 ? -1 : 1;
  const gcd = mathGcd(numerator, denominator);
  const n = numerator / gcd * sign;
  const d = Math.abs(denominator / gcd);
  return d === 1 ? String(n) : `${n}/${d}`;
}

function mathFormatPolynomial(a, b, c) {
  const terms = [];
  const addTerm = (coefficient, variable) => {
    if (coefficient === 0) return;
    const sign = coefficient < 0 ? "-" : "+";
    const absolute = Math.abs(coefficient);
    const value = variable ? (absolute === 1 ? "" : absolute) + variable : String(absolute);
    if (terms.length === 0) terms.push((coefficient < 0 ? "-" : "") + value);
    else terms.push(" " + sign + " " + value);
  };
  addTerm(a, "x^2");
  addTerm(b, "x");
  addTerm(c, "");
  return terms.join("") || "0";
}

function mathFormatXMinus(value) {
  if (value < 0) return "x + " + Math.abs(value);
  if (value > 0) return "x − " + value;
  return "x";
}
function mathFormatRootFactor(root) {
  return "(" + mathFormatXMinus(root) + ")";
}
function mathBuildSetQuestion(difficulty, index) {
  const levelSize = difficulty === "basic" ? 5 : difficulty === "standard" ? 7 : 9;
  const universe = Array.from({ length: levelSize }, (_, i) => i + 1);
  const probability = difficulty === "basic" ? 0.45 : difficulty === "standard" ? 0.5 : 0.55;
  const A = universe.filter(() => Math.random() < probability);
  const B = universe.filter(() => Math.random() < probability);
  const setText = values => "{" + [...values].sort((a, b) => a - b).join(", ") + "}";
  const intersection = (left, right) => left.filter(value => right.includes(value));
  const union = (left, right) => [...new Set([...left, ...right])];
  const difference = (left, right) => left.filter(value => !right.includes(value));
  const complement = values => difference(universe, values);
  const type = index % 7;

  if (difficulty !== "basic" && type < 5) {
    const C = universe.filter(() => Math.random() < (difficulty === "advanced" ? 0.5 : 0.45));
    let answer;
    let expression;
    if (difficulty === "standard") {
      if (type % 3 === 0) {
        answer = union(A, intersection(B, C));
        expression = "A ∪ (B ∩ C)";
      } else if (type % 3 === 1) {
        answer = union(difference(A, B), C);
        expression = "(A \\ B) ∪ C";
      } else {
        answer = intersection(union(A, B), C);
        expression = "(A ∪ B) ∩ C";
      }
    } else {
      if (type % 3 === 0) {
        answer = intersection(union(A, B), complement(C));
        expression = "(A ∪ B) ∩ C の補集合";
      } else if (type % 3 === 1) {
        answer = difference(A, intersection(B, C));
        expression = "A \\ (B ∩ C)";
      } else {
        answer = union(intersection(A, B), difference(C, A));
        expression = "(A ∩ B) ∪ (C \\ A)";
      }
    }
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) +
        "、B = " + setText(B) + "、C = " + setText(C) +
        " のとき、次の集合を求めよ。\n" + expression,
      answers: [setText(answer)], answerType: "set",
      explanation: "かっこの内側から順に集合の演算を行う。\n" +
        expression + " = " + setText(answer) + "。",
      unit: "集合と命題｜複合的な集合の演算", type: "set-composite"
    };
  }

  if (type === 0) {
    const answer = union(A, B);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、A ∪ B を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "和集合は、AまたはBの少なくとも一方に属する要素全体。\nA ∪ B = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-union"
    };
  }
  if (type === 1) {
    const answer = intersection(A, B);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、A ∩ B を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "共通部分は、AとBの両方に属する要素全体。\nA ∩ B = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-intersection"
    };
  }
  if (type === 2) {
    const answer = difference(A, B);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、A \\ B を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "A \\ B は、Aに属しBには属さない要素全体。\nA \\ B = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-difference"
    };
  }
  if (type === 3) {
    const answer = complement(A);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) +
        " のとき、A の補集合を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "補集合は、全体集合Uに属しAには属さない要素全体。\nAの補集合 = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-complement"
    };
  }
  if (type === 4) {
    const answer = type === 4 ? complement(union(A, B)) : complement(intersection(A, B));
    const expression = type === 4 ? "(A ∪ B) の補集合" : "(A ∩ B) の補集合";
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、" + expression + "を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "全体集合Uの要素から、指定された集合に属する要素を除く。\n答えは " + setText(answer) + "。",
      unit: "集合と命題｜ド・モルガンの法則", type: "set-de-morgan"
    };
  }
  if (type === 5) {
    const right = B.length && B.length < universe.length ? B : universe.slice(0, -1);
    const left = index % 2 === 0
      ? right.filter(() => Math.random() < 0.7)
      : union(right, [universe.find(value => !right.includes(value))]);
    const actual = left.every(value => right.includes(value));
    return {
      prompt: "A = " + setText(left) + "、B = " + setText(right) +
        " とする。命題「A ⊆ B」は真か偽か。",
      answers: [actual ? "真" : "偽"], answerType: "truth",
      explanation: actual
        ? "Aのすべての要素がBにも含まれているため、A ⊆ B は真。"
        : "AにBには含まれない要素があるため、A ⊆ B は偽。",
      unit: "集合と命題｜部分集合", type: "subset-check"
    };
  }

  const propositionType = mathRandomInt(0, 6);
  const multiple = difficulty === "advanced" ? 24 : difficulty === "standard" ? 10 : 6;
  const divisor = difficulty === "advanced" ? 6 : difficulty === "standard" ? 5 : 3;
  const base = "nが" + multiple + "の倍数ならば、nは" + divisor + "の倍数である";
  const variants = [
    { name: "もとの命題", statement: base, truth: true,
      explanation: multiple + "の倍数は必ず" + divisor + "の倍数なので、命題は真。" },
    { name: "逆", statement: "nが" + divisor + "の倍数ならば、nは" + multiple + "の倍数である", truth: false,
      explanation: "n = " + divisor + " は" + divisor + "の倍数だが" + multiple + "の倍数ではないため、偽。" },
    { name: "裏", statement: "nが" + multiple + "の倍数でないならば、nは" + divisor + "の倍数でない", truth: false,
      explanation: "n = " + divisor + " は" + multiple + "の倍数ではないが" + divisor + "の倍数なので、偽。" },
    { name: "対偶", statement: "nが" + divisor + "の倍数でないならば、nは" + multiple + "の倍数でない", truth: true,
      explanation: "もとの命題と対偶は真偽が一致するため、真。" },
    { name: "十分条件", statement: "「nが" + multiple + "の倍数である」は「nが" + divisor + "の倍数である」ための十分条件である", truth: true,
      explanation: multiple + "の倍数なら必ず" + divisor + "の倍数になるため、十分条件である。" },
    { name: "必要条件", statement: "「nが" + multiple + "の倍数である」は「nが" + divisor + "の倍数である」ための必要条件である", truth: false,
      explanation: divisor + "の倍数でも" + multiple + "の倍数とは限らないため、必要条件ではない。" },
    { name: "必要十分条件", statement: "「nが" + multiple + "の倍数である」は「nが" + divisor + "の倍数である」ための必要十分条件である", truth: false,
      explanation: "十分条件ではあるが、必要条件ではないため、必要十分条件ではない。" }
  ];
  const selected = variants[propositionType];
  return {
    prompt: propositionType >= 4
      ? "P：nが" + multiple + "の倍数である、Q：nが" + divisor + "の倍数である。\n次の記述は正しいか。\n" + selected.statement
      : "命題「" + base + "」について、次の命題は真か偽か。\n" +
        selected.name + "：「" + selected.statement + "」",
    answers: [selected.truth ? "真" : "偽"], answerType: "truth",
    explanation: selected.explanation,
    unit: propositionType >= 4
      ? "集合と命題｜必要十分条件"
      : "集合と命題｜命題の逆・裏・対偶",
    type: "proposition-" + selected.name
  };
}


// 出題モード別の追加パターン
function mathBuildExpressionQuestionV2(level,index,mode){
  const lists={
    mixed:{basic:["add","expand","radical","inequality","common","absolute","subtract","compare"],standard:["multiply","expand2","factor","radical2","negative","absolute","difference","value"],advanced:["group","substitution","parameter","radical2","factor","value","absolute","compare"]},
    unit:{basic:["expand","common","add","inequality","radical","subtract","absolute","difference"],standard:["factor","expand2","multiply","negative","radical2","value","difference","absolute"],advanced:["group","substitution","parameter","radical2","factor","value","absolute","compare"]}
  };
  const list=lists[mode==="unit"?"unit":"mixed"][level],type=list[index%list.length],r=mathRandomInt;
  const poly=(a,b,c)=>mathFormatPolynomial(a,b,c),sg=n=>n<0?" − "+Math.abs(n):" + "+n,base="数と式｜";
  if(type==="add"||type==="subtract"){
    const p=[r(1,4),r(-6,6),r(-8,8)],q=[r(1,4),r(-6,6),r(-8,8)],s=type==="add"?1:-1,z=p.map((v,i)=>v+s*q[i]),ans=poly(...z);
    return {prompt:"("+poly(...p)+") "+(s>0?"+":"−")+" ("+poly(...q)+") を計算せよ。",answers:[ans],explanation:"同じ次数の項をまとめる。答えは "+ans+"。",unit:base+(s>0?"多項式の加法":"多項式の減法"),type:type};
  }
  if(type==="expand"||type==="expand2"){
    const a=type==="expand"?1:r(2,4),b=r(-6,6)||2,c=type==="expand"?1:r(1,4),d=type==="expand"?b:(r(-6,6)||-3),ans=poly(a*c,a*d+b*c,b*d);
    return {prompt:"("+(a===1?"x":a+"x")+sg(b)+")("+(c===1?"x":c+"x")+sg(d)+") を展開せよ。",answers:[ans],explanation:"分配法則で展開し、同類項をまとめる。答えは "+ans+"。",unit:base+"展開",type:type};
  }
  if(type==="common"||type==="difference"||type==="factor"){
    const a=r(2,8),b=r(1,6);
    if(type==="common"){const ans=a+"x(x+"+b+")";return {prompt:a+"x² + "+(a*b)+"x を因数分解せよ。",answers:[ans],explanation:"共通因数 "+a+"x をくくり出す。答えは "+ans+"。",unit:base+"因数分解・共通因数",type:type};}
    if(type==="difference"){const ans="(x-"+a+")(x+"+a+")";return {prompt:"x² − "+(a*a)+" を因数分解せよ。",answers:[ans,"(x+"+a+")(x-"+a+")"],explanation:"平方の差を利用する。答えは "+ans+"。",unit:base+"因数分解・平方の差",type:type};}
    const ans="(x+"+a+")(x+"+b+")";return {prompt:"x² + "+(a+b)+"x + "+a*b+" を因数分解せよ。",answers:[ans,"(x+"+b+")(x+"+a+")"],explanation:"積が "+a*b+"、和が "+(a+b)+" となる2数を探す。答えは "+ans+"。",unit:base+"因数分解・二次式",type:type};
  }
  if(type==="group"||type==="substitution"){
    const a=r(2,5),b=r(1,5),expr=type==="group"?"x³ + "+a+"x² + "+b+"x + "+a*b:"x⁴ − "+a*a+"x²",ans=type==="group"?"(x+"+a+")(x²+"+b+")":"x²(x-"+a+")(x+"+a+")";
    return {prompt:expr+" を因数分解せよ。",answers:[ans],explanation:"式の形に注目して因数分解する。答えは "+ans+"。",unit:base+"因数分解・工夫",type:type};
  }
  if(type==="radical"||type==="radical2"){
    const d=[2,3,5,6,7,10,11,13][r(0,7)],a=r(2,7),b=r(2,6),ans=type==="radical"?a+"√"+d:(a+b)+"√"+d;
    const prompt=type==="radical"?"√"+(a*a*d)+" を簡単にせよ。":"√"+(a*a*d)+" + √"+(b*b*d)+" を簡単にせよ。";
    return {prompt:prompt,answers:[ans,ans.replace("√","sqrt(")+")",ans.replace("√","√(")+")"],explanation:"平方因子を根号の外に出し、同類項をまとめる。答えは "+ans+"。",unit:base+"実数・平方根",type:type};
  }
  if(type==="parameter"){
    const x0=r(2,6),a=r(2,5),c=r(-5,5),b=a*x0+c;
    return {prompt:"不等式 ax"+sg(c)+" > "+b+" の解が x > "+x0+" となるとき、定数aの値を求めよ。",
      answers:[String(a)],explanation:"境界 x = "+x0+" を代入すると ax"+sg(c)+" = "+b+"。よって a = "+a+"。",
      unit:base+"一次不等式・係数の決定",type:type};
  }
  if(type==="inequality"||type==="negative"){
    const a=r(2,level==="advanced"?8:5),x=r(-6,8),c=r(-8,8),neg=type==="negative",k=neg?-a:a,t=neg?-c:c,rhs=k*x+t,rel=r(0,1)?"<":">",shown=neg?(rel==="<"?">":"<"):rel,ans="x"+rel+x;
    return {prompt:k+"x"+sg(t)+" "+shown+" "+rhs+" を解け。",answers:[ans],explanation:"係数が"+(neg?"負なので不等号を逆にする。":"正なので不等号の向きは変わらない。")+" 答えは "+ans+"。",unit:base+"一次不等式",type:type};
  }
  if(type==="absolute"){
    const x1=r(-8,3),x2=r(4,10),c=x1+x2,d=x2-x1;
    return {prompt:"|2x − "+c+"| = "+d+" を解け。解は小さい順に答えること。",answers:[x1+","+x2,"x="+x1+","+x2],answerType:"roots",explanation:"絶対値の定義から2つの場合に分ける。x = "+x1+", "+x2+"。",unit:base+"実数・絶対値",type:type};
  }
  if(type==="value"){
    const a=r(1,5),b=r(-6,6),c=r(-8,8),x=r(-3,4),ans=a*x*x+b*x+c;
    return {prompt:"P(x) = "+poly(a,b,c)+" のとき、P("+x+") を求めよ。",answers:[String(ans)],explanation:"x = "+x+" を代入して計算する。答えは "+ans+"。",unit:base+"多項式の値",type:type};
  }
  const a=r(2,12),b=r(2,12),rel=a<b?"<":a>b?">":"=";
  return {prompt:"√"+(a*a)+" □ "+b+" の□に入る記号（<、>、=）を答えよ。",answers:[rel],explanation:"√"+(a*a)+" = "+a+" なので、"+a+" と "+b+" を比較する。",unit:base+"実数の大小",type:"compare"};
}

function mathBuildSetQuestionV2(level,index,mode){
  const lists={mixed:{basic:["union","intersection","complement","subset","cardinality","proposition"],standard:["venn","difference","de-morgan","converse","negation","condition"],advanced:["venn-total","composite","counterexample","condition","logic","de-morgan"]},unit:{basic:["set-expression","subset","cardinality","union","complement","intersection"],standard:["venn","difference","de-morgan","converse","negation","condition"],advanced:["composite","venn-total","counterexample","condition","logic","de-morgan"]}};
  const pool=lists[mode==="unit"?"unit":"mixed"][level],type=pool[index%pool.length],U=[1,2,3,4,5,6,7,8,9,10],A=U.filter(()=>Math.random()<.48),B=U.filter(()=>Math.random()<.48),C=U.filter(()=>Math.random()<.48);
  const fmt=x=>"{"+[...x].sort((a,b)=>a-b).join(", ")+"}",uni=(x,y)=>[...new Set([...x,...y])].sort((a,b)=>a-b),inter=(x,y)=>x.filter(v=>y.includes(v)),diff=(x,y)=>x.filter(v=>!y.includes(v)),comp=x=>diff(U,x);
  if(["union","intersection","complement","difference","set-expression"].includes(type)){
    let exp,ans;if(type==="union"){exp="A ∪ B";ans=uni(A,B);}else if(type==="intersection"){exp="A ∩ B";ans=inter(A,B);}else if(type==="complement"){exp="A の補集合";ans=comp(A);}else if(type==="difference"){exp="A \\ B";ans=diff(A,B);}else{exp="(A ∪ B) \\ C";ans=diff(uni(A,B),C);}
    return {prompt:"U = "+fmt(U)+", A = "+fmt(A)+", B = "+fmt(B)+", C = "+fmt(C)+" とする。"+exp+" を求めよ。",answers:[fmt(ans)],answerType:"set",explanation:"集合の演算の定義に従って要素を整理する。答えは "+fmt(ans)+"。",unit:"集合と命題｜集合の演算",type:type};
  }
  if(type==="subset"){const yes=Math.random()<.5,left=yes?[2,4]:[2,7];return {prompt:"A = "+fmt(left)+"、B = {2, 4, 6, 8} とする。A ⊆ B は真か偽か。",answers:[yes?"真":"偽"],answerType:"truth",explanation:yes?"Aのすべての要素がBに含まれる。":"7はBに含まれない。",unit:"集合と命題｜部分集合",type:type};}
  if(type==="cardinality"){const both=inter(A,B).length,ans=A.length+B.length-both;return {prompt:"n(A) = "+A.length+"、n(B) = "+B.length+"、n(A ∩ B) = "+both+" のとき、n(A ∪ B) を求めよ。",answers:[String(ans)],explanation:"n(A ∪ B) = n(A) + n(B) − n(A ∩ B) = "+ans+"。",unit:"集合と命題｜集合の要素数",type:type};}
  if(type==="venn"||type==="venn-total"){const a=mathRandomInt(14,30),b=mathRandomInt(12,28),both=mathRandomInt(3,Math.min(a,b)-1),none=mathRandomInt(2,9),ans=a+b-both+(type==="venn-total"?none:0);return {prompt:type==="venn"?"Aに該当する人は"+a+"人、Bに該当する人は"+b+"人、両方に該当する人は"+both+"人。少なくとも一方に該当する人は何人か。":"Aに該当する人は"+a+"人、Bに該当する人は"+b+"人、両方に該当する人は"+both+"人、どちらにも該当しない人は"+none+"人。全体は何人か。",answers:[String(ans)],explanation:"包除原理より "+a+" + "+b+" − "+both+" = "+(a+b-both)+"人。"+(type==="venn-total"?"該当しない人を加える。":""),unit:"集合と命題｜ベン図",type:type};}
  if(type==="de-morgan"){const e=Math.random()<.5?"(A ∪ B) の補集合 = A の補集合 ∩ B の補集合":"(A ∩ B) の補集合 = A の補集合 ∪ B の補集合";return {prompt:"次の等式は常に成り立つか。真か偽か。\n"+e,answers:["真"],answerType:"truth",explanation:"ド・モルガンの法則より常に成り立つ。",unit:"集合と命題｜ド・モルガンの法則",type:type};}
  if(type==="composite"){const ans=diff(uni(A,B),inter(B,C));return {prompt:"A = "+fmt(A)+"、B = "+fmt(B)+"、C = "+fmt(C)+" とする。(A ∪ B) \\ (B ∩ C) を求めよ。",answers:[fmt(ans)],answerType:"set",explanation:"先にB ∩ Cを求め、その集合をA ∪ Bから除く。答えは "+fmt(ans)+"。",unit:"集合と命題｜複合的な集合の演算",type:type};}
  if(type==="converse"||type==="negation"||type==="counterexample"||type==="proposition"){
    let prompt,answer,explanation;
    if(type==="converse"){const m=mathRandomInt(2,5),k=m*mathRandomInt(2,4);prompt="命題「整数nが"+k+"の倍数ならば、nは"+m+"の倍数である」の逆は真か偽か。";answer="偽";explanation="n = "+m+" は"+m+"の倍数だが"+k+"の倍数ではない。";}
    else if(type==="negation"){prompt="「すべての実数xについて x² ≥ 0」の否定は「ある実数xについて x² < 0」である。この否定の作り方は正しいか。";answer="真";explanation="「すべて」の否定は「ある」、「以上」の否定は「未満」。";}
    else if(type==="counterexample"){prompt="命題「整数nが奇数ならば、n²は偶数である」は真か偽か。";answer="偽";explanation="n = 1 は反例になる。";}
    else{prompt="命題「整数nが12の倍数ならば、nは3の倍数である」は真か偽か。";answer="真";explanation="12の倍数は必ず3の倍数でもある。";}
    return {prompt:prompt,answers:[answer],answerType:"truth",explanation:explanation,unit:"集合と命題｜命題・否定・反例",type:type};
  }
  if(type==="condition"){
    const variant=mathRandomInt(0,3);
    const prompts=[
      "P：x = 2、Q：x² = 4 とする。PはQの十分条件か。",
      "P：x = 2、Q：x² = 4 とする。PはQの必要条件か。",
      "P：x² = 4、Q：x = 2 とする。PはQの必要条件か。",
      "P：x² = 4、Q：x = 2 とする。PはQの十分条件か。"
    ];
    const answer=variant===0||variant===2?"真":"偽";
    const explanations=[
      "x = 2ならx² = 4となるため十分条件である。",
      "x² = 4でもx = −2の場合があるため必要条件ではない。",
      "x = 2なら必ずx² = 4となるため、PはQの必要条件である。",
      "x² = 4にはx = −2も含まれるため、PはQの十分条件ではない。"
    ];
    return {prompt:prompts[variant]+" 真か偽か。",answers:[answer],answerType:"truth",explanation:explanations[variant],unit:"集合と命題｜必要条件・十分条件",type:type};
  }
  return {prompt:"命題「pならばq」が真ならば、その対偶「qでないならばpでない」も真か偽か。",answers:["真"],answerType:"truth",explanation:"命題と対偶の真偽は一致する。",unit:"集合と命題｜命題の対偶",type:"logic"};
}


function mathBuildQuadraticQuestion(level, index, mode) {
  const patterns = {
    mixed: {
      basic: ["axis", "extreme", "value", "solve", "discriminant", "vertex"],
      standard: ["vertex", "inequality", "coefficient", "interval", "discriminant", "solve"],
      advanced: ["tangent", "interval", "coefficient", "inequality", "vertex", "discriminant"]
    },
    unit: {
      basic: ["vertex", "axis", "extreme", "solve", "value", "discriminant", "axis", "vertex"],
      standard: ["complete", "inequality", "coefficient", "interval", "vertex", "discriminant", "solve", "coefficient"],
      advanced: ["tangent", "interval", "coefficient", "inequality", "parameter", "vertex", "discriminant", "interval"]
    }
  };
  const pool = patterns[mode === "unit" ? "unit" : "mixed"][level];
  const type = pool[index % pool.length];
  const r = mathRandomInt;
  const signed = n => n < 0 ? " − " + Math.abs(n) : " + " + n;
  const vertexForm = (a, p, q) =>
    (a === 1 ? "" : a === -1 ? "-" : a) + "(x" +
    (p < 0 ? " + " + Math.abs(p) : p > 0 ? " − " + p : "") + ")²" + signed(q);
  const base = "2次関数｜";

  if (type === "axis" || type === "vertex" || type === "extreme") {
    const a = level === "basic" ? r(1, 3) : (Math.random() < 0.5 ? -1 : 1) * r(1, 3);
    const p = r(-6, 6), q = r(-8, 8), form = vertexForm(a, p, q);
    if (type === "axis") return {
      prompt: "次の2次関数の軸の方程式を求めよ。\ny = " + form,
      answers: ["x=" + p, String(p)],
      explanation: "頂点形式 y = a(x − p)² + q の軸は x = p。したがって x = " + p + "。",
      unit: base + "グラフと軸", type
    };
    if (type === "extreme") return {
      prompt: "次の2次関数の頂点のy座標を求めよ。\ny = " + form,
      answers: [String(q)],
      explanation: "頂点形式から頂点は (" + p + ", " + q + ")。y座標は " + q + "。",
      unit: base + "最大・最小", type
    };
    return {
      prompt: "次の2次関数の頂点の座標を答えよ。x座標、y座標の順にコンマで区切ること。\ny = " + form,
      answers: [p + "," + q], answerType: "roots",
      explanation: "頂点形式から頂点は (" + p + ", " + q + ")。",
      unit: base + "グラフと頂点", type
    };
  }

  if (type === "value") {
    const a = r(1, 4), p = r(-4, 4), q = r(-7, 7), x = p + r(-3, 3);
    const answer = a * (x - p) ** 2 + q;
    return {
      prompt: "f(x) = " + vertexForm(a, p, q) + " のとき、f(" + x + ") の値を求めよ。",
      answers: [String(answer)],
      explanation: "x = " + x + " を代入して計算する。答えは " + answer + "。",
      unit: base + "関数の値", type
    };
  }

  if (type === "solve") {
    const x1 = r(-7, 3), x2 = r(4, 9), a = r(1, 3);
    const b = -a * (x1 + x2), c = a * x1 * x2;
    const expression = mathFormatPolynomial(a, b, c);
    return {
      prompt: "次の2次方程式を解け。解は小さい順に2つ答えること。\n" + expression + " = 0",
      answers: [[x1, x2].sort((m, n) => m - n).join(",")],
      answerType: "roots",
      explanation: "左辺を " + a + mathFormatRootFactor(x1) + mathFormatRootFactor(x2) + " と因数分解できる。よって x = " + x1 + ", " + x2 + "。",
      unit: base + "2次方程式", type
    };
  }

  if (type === "discriminant") {
    const a = r(1, 3), b = r(-8, 8), c = r(-6, 8);
    const d = b * b - 4 * a * c, count = d > 0 ? 2 : d === 0 ? 1 : 0;
    return {
      prompt: "2次関数 y = " + mathFormatPolynomial(a, b, c) + " のグラフとx軸との共有点は何個か。",
      answers: [String(count)],
      explanation: "判別式 D = b² − 4ac = " + d + (d > 0 ? " > 0 なので2個。" : d === 0 ? " = 0 なので1個。" : " < 0 なので0個。"),
      unit: base + "グラフとx軸の位置関係", type
    };
  }

  if (type === "inequality") {
    const x1 = r(-7, 1), x2 = r(x1 + 2, 8);
    const expression = mathFormatPolynomial(1, -(x1 + x2), x1 * x2);
    return {
      prompt: "次の2次不等式を解け。\n" + expression + " < 0",
      answers: [x1 + "<x<" + x2],
      explanation: "左辺は " + mathFormatRootFactor(x1) + mathFormatRootFactor(x2) + "。上に開く放物線がx軸より下にある範囲は2つの解の間。",
      unit: base + "2次不等式", type
    };
  }

  if (type === "coefficient") {
    const p = r(-4, 4), q = r(-6, 6), t = p + r(1, 4), a = r(1, 5);
    const value = a * (t - p) ** 2 + q;
    return {
      prompt: "2次関数 y = a(" + mathFormatXMinus(p) + ")²" + signed(q) + " が点 (" + t + ", " + value + ") を通るとき、定数aを求めよ。",
      answers: [String(a)],
      explanation: "点の座標を代入して整理すると a = " + a + "。",
      unit: base + "2次関数の決定", type
    };
  }

  if (type === "interval") {
    const p = r(-6, 6), q = r(-8, 8);
    const left = p + r(-5, 1), right = p + r(1, 5);
    const minX = p < left ? left : p > right ? right : p;
    const min = (minX - p) ** 2 + q;
    const maxX = Math.abs(left - p) > Math.abs(right - p) ? left : right;
    const max = (maxX - p) ** 2 + q, askMax = Math.random() < 0.5;
    return {
      prompt: "関数 y = (" + mathFormatXMinus(p) + ")²" + signed(q) + " の " + left + " ≤ x ≤ " + right + " における" + (askMax ? "最大値" : "最小値") + "を求めよ。",
      answers: [String(askMax ? max : min)],
      explanation: "頂点と区間の両端での値を比較する。答えは " + (askMax ? max : min) + "。",
      unit: base + "定義域と最大・最小", type
    };
  }

  if (type === "tangent" || type === "parameter") {
    const b = 2 * r(-5, 5), k = b * b / 4;
    return {
      prompt: "2次関数 y = x²" + signed(b) + "x + k のグラフがx軸に接するとき、定数kの値を求めよ。",
      answers: [String(k)],
      explanation: "x軸に接する条件は判別式 D = 0。b² − 4k = 0 より k = " + k + "。",
      unit: base + "判別式と定数の決定", type
    };
  }

  const b = 2 * r(-5, 5), c = r(-8, 8), p = -b / 2, q = c - p * p;
  const vertex = "(x" + (p < 0 ? "+" + Math.abs(p) : p > 0 ? "-" + p : "") + ")²" + signed(q);
  return {
    prompt: "次の2次関数を平方完成せよ。\ny = x²" + signed(b) + "x" + signed(c),
    answers: [vertex],
    explanation: "平方完成すると y = " + vertex + "。",
    unit: base + "平方完成", type: "complete"
  };
}


function mathBuildTrigonometryQuestion(level, index, mode) {
  const pools = {
    mixed: {
      basic: ["ratio", "special", "right", "area", "sine"],
      standard: ["extended", "sine", "cosine", "area", "elevation", "sine"],
      advanced: ["sineSolve", "cosineSolve", "areaReverse", "spatial", "multi"]
    },
    unit: {
      basic: ["ratio", "special", "right", "area", "sine", "ratio", "right"],
      standard: ["extended", "sine", "cosine", "area", "elevation", "sine", "cosine"],
      advanced: ["sineSolve", "cosineSolve", "areaReverse", "spatial", "multi", "cosineSolve"]
    }
  };
  const list = pools[mode === "unit" ? "unit" : "mixed"][level];
  const type = list[index % list.length];
  const base = "図形と計量｜";
  const r = mathRandomInt;
  const ratios = {
    "30": { sin: "1/2", cos: "√3/2", tan: "√3/3" },
    "45": { sin: "√2/2", cos: "√2/2", tan: "1" },
    "60": { sin: "√3/2", cos: "1/2", tan: "√3" },
    "120": { sin: "√3/2", cos: "-1/2", tan: "-√3" },
    "135": { sin: "√2/2", cos: "-√2/2", tan: "-1" },
    "150": { sin: "1/2", cos: "-√3/2", tan: "-√3/3" },
    "210": { sin: "-1/2", cos: "-√3/2", tan: "√3/3" },
    "225": { sin: "-√2/2", cos: "-√2/2", tan: "1" },
    "240": { sin: "-√3/2", cos: "-1/2", tan: "√3" },
    "300": { sin: "-√3/2", cos: "1/2", tan: "-√3" },
    "315": { sin: "-√2/2", cos: "√2/2", tan: "-1" },
    "330": { sin: "-1/2", cos: "√3/2", tan: "-√3/3" }
  };
  const rootAlt = value => value.replace(/√(\d+)/g, "sqrt($1)");

  if (type === "ratio" || type === "special" || type === "extended") {
    const angles = type === "extended"
      ? ["120", "135", "150", "210", "225", "240", "300", "315", "330"]
      : ["30", "45", "60"];
    const angle = angles[r(0, angles.length - 1)];
    const ratio = ["sin", "cos", "tan"][r(0, 2)];
    const answer = ratios[angle][ratio];
    return {
      prompt: "θ = " + angle + "° のとき、" + ratio + " θ の値を求めよ。",
      answers: [answer, rootAlt(answer)],
      explanation: "特殊角の三角比と象限による符号を用いる。答えは " + answer + "。",
      unit: base + (type === "extended" ? "三角比の拡張" : "三角比の基本"), type
    };
  }

  if (type === "right") {
    const v = [
      { a: 3, b: 4, c: 5, ratio: "sin", answer: "3/5", explanation: "対辺/斜辺" },
      { a: 5, b: 12, c: 13, ratio: "cos", answer: "12/13", explanation: "隣辺/斜辺" },
      { a: 8, b: 15, c: 17, ratio: "tan", answer: "8/15", explanation: "対辺/隣辺" }
    ][r(0, 2)];
    return {
      prompt: "直角三角形ABCで、∠C = 90°、AB = " + v.c + "、BC = " + v.a +
        "、CA = " + v.b + " とする。" + v.ratio + " A の値を求めよ。",
      answers: [v.answer],
      explanation: v.ratio + " A = " + v.explanation + " = " + v.answer + "。",
      unit: base + "三角比の定義", type
    };
  }

  if (type === "sine" || type === "sineSolve") {
    const v = [
      { a: 6, A: 30, B: 90, answer: "12" },
      { a: 4, A: 30, B: 60, answer: "4√3" },
      { a: 8, A: 90, B: 30, answer: "4" },
      { a: 6, A: 30, B: 60, answer: "6√3" }
    ][r(0, 3)];
    return {
      prompt: "三角形ABCで、a = " + v.a + "、∠A = " + v.A + "°、∠B = " + v.B +
        "°である。正弦定理を用いて辺bの長さを求めよ。",
      answers: [v.answer, rootAlt(v.answer)],
      explanation: "正弦定理より b = a sin B / sin A。代入して b = " + v.answer + "。",
      unit: base + "正弦定理", type
    };
  }

  if (type === "cosine") {
    const v = [
      { a: 5, b: 5, C: 60, answer: "5" },
      { a: 3, b: 4, C: 90, answer: "5" },
      { a: 5, b: 7, C: 60, answer: "√39" }
    ][r(0, 2)];
    return {
      prompt: "三角形ABCで、a = " + v.a + "、b = " + v.b + "、∠C = " + v.C +
        "°である。余弦定理を用いて辺cの長さを求めよ。",
      answers: [v.answer, rootAlt(v.answer)],
      explanation: "余弦定理 c² = a² + b² − 2ab cos C に代入する。c = " + v.answer + "。",
      unit: base + "余弦定理", type
    };
  }

  if (type === "area") {
    const v = [
      { a: 6, b: 8, C: 30, answer: "12" },
      { a: 5, b: 6, C: 90, answer: "15" },
      { a: 4, b: 10, C: 30, answer: "10" },
      { a: 8, b: 8, C: 60, answer: "16√3" }
    ][r(0, 3)];
    return {
      prompt: "三角形ABCで、辺a = " + v.a + "、辺b = " + v.b + "、その間の角∠C = " + v.C +
        "°である。三角形ABCの面積を求めよ。",
      answers: [v.answer, rootAlt(v.answer)],
      explanation: "面積 S = 1/2 ab sin C に代入する。S = " + v.answer + "。",
      unit: base + "三角形の面積", type
    };
  }

  if (type === "elevation" || type === "spatial") {
    const v = [
      { length: 10, angle: 30, answer: "5", object: "斜面に沿った長さ10 mの道" },
      { length: 8, angle: 30, answer: "4", object: "長さ8 mのはしご" },
      { length: 12, angle: 60, answer: "6√3", object: "長さ12 mのロープ" }
    ][r(0, 2)];
    return {
      prompt: v.object + "が水平面となす角は" + v.angle + "°である。垂直方向の高さを求めよ。",
      answers: [v.answer, rootAlt(v.answer)],
      explanation: "高さ = 斜辺×sin(角度) = " + v.length + "×sin" + v.angle + "° = " + v.answer + " m。",
      unit: base + "空間図形への応用", type
    };
  }

  if (type === "cosineSolve") {
    const v = [
      { a: 5, b: 5, c: 5, angle: 60, shownC: "5" },
      { a: 3, b: 4, c: 5, angle: 90, shownC: "5" },
      { a: 5, b: 5, c: 5 * Math.sqrt(3), angle: 120, shownC: "5√3" }
    ][r(0, 2)];
    return {
      prompt: "三角形ABCで、a = " + v.a + "、b = " + v.b + "、c = " + v.shownC +
        " である。余弦定理を用いて∠Cを求めよ。",
      answers: [String(v.angle)],
      explanation: "cos C = (a² + b² − c²)/(2ab) より、∠C = " + v.angle + "°。",
      unit: base + "余弦定理の応用", type
    };
  }

  if (type === "areaReverse") {
    const v = [
      { area: 12, a: 6, b: 8, answer: "1/2" },
      { area: 15, a: 5, b: 6, answer: "1" },
      { area: 10, a: 4, b: 10, answer: "1/2" }
    ][r(0, 2)];
    return {
      prompt: "三角形ABCの面積が" + v.area + "、辺a = " + v.a + "、辺b = " + v.b +
        "である。∠Cについて sin C の値を求めよ。",
      answers: [v.answer],
      explanation: "S = 1/2 ab sin C より、sin C = 2S/(ab) = " + v.answer + "。",
      unit: base + "面積公式の逆利用", type
    };
  }

  return {
    prompt: "水平な地面上の点から塔の頂点を見上げた角度は30°、塔の頂点までの直線距離は10 mであった。塔の高さを求めよ。",
    answers: ["5"],
    explanation: "sin30° = 高さ/10 より、高さ = 10×1/2 = 5 m。",
    unit: base + "複合的な図形と計量", type: "multi"
  };
}

function mathBuildQuestion(difficulty, index, unit, mode) {
  if (unit === "math2-expression-proof") return mathBuildMath2ExpressionProofQuestion(difficulty, index, mode);
  if (unit === "math2-complex-equations") return mathBuildMath2ComplexEquationsQuestion(difficulty, index, mode);
  if (unit === "math2-coordinate-geometry") return mathBuildMath2CoordinateGeometryQuestion(difficulty, index, mode);
  if (unit === "math2-trigonometry") return mathBuildMath2TrigonometryQuestion(difficulty, index, mode);
  if (unit === "math1-sets") return mathBuildSetQuestionV2(difficulty, index, mode);
  if (unit === "math1-quadratic") return mathBuildQuadraticQuestion(difficulty, index, mode);
  if (unit === "math1-trigonometry") return mathBuildTrigonometryQuestion(difficulty, index, mode);
  if (unit === "math1-data-analysis") return mathBuildDataAnalysisQuestion(difficulty, index, mode);
  if (unit === "mathA-counting-probability") return mathBuildCountingProbabilityQuestion(difficulty, index, mode);
  if (unit === "mathA-geometry") return mathBuildGeometryQuestion(difficulty, index, mode);
  if (unit === "mathA-human-activities") return mathBuildHumanActivitiesQuestion(difficulty, index, mode);
  return mathBuildExpressionQuestionV2(difficulty, index, mode);
}

function mathGetCourseTitle(question) {
  const unit = question.unit || "";
  if (unit.startsWith("式と証明") || unit.startsWith("複素数と方程式") ||
      unit.startsWith("図形と方程式") || unit.startsWith("三角関数") ||
      unit.startsWith("指数関数と対数関数") || unit.startsWith("微分法と積分法")) return "数学Ⅱ";
  if (unit.startsWith("数列") || unit.startsWith("統計的な推測")) return "数学B";
  if (unit.startsWith("関数") || unit.startsWith("極限") ||
      unit.startsWith("微分法") || unit.startsWith("積分法")) return "数学Ⅲ";
  if (unit.startsWith("平面ベクトル") || unit.startsWith("空間ベクトル") ||
      unit.startsWith("複素数平面") || unit.startsWith("式と曲線")) return "数学C";
  return [
    "場合の数と確率",
    "図形の性質",
    "数学と人間の活動"
  ].some(title => unit.startsWith(title)) ? "数学A" : "数学Ⅰ";
}

function mathGetUnitTitle(question) {
  if (question.unit.startsWith("式と証明")) return "式と証明";
  if (question.unit.startsWith("複素数と方程式")) return "複素数と方程式";
  if (question.unit.startsWith("図形と方程式")) return "図形と方程式";
  if (question.unit.startsWith("三角関数")) return "三角関数";
  if (question.unit.startsWith("指数関数と対数関数")) return "指数関数と対数関数";
  if (question.unit.startsWith("微分法と積分法")) return "微分法と積分法";
  if (question.unit.startsWith("数列")) return "数列";
  if (question.unit.startsWith("統計的な推測")) return "統計的な推測";
  if (question.unit.startsWith("関数")) return "関数";
  if (question.unit.startsWith("極限")) return "極限";
  if (question.unit.startsWith("微分法")) return "微分法";
  if (question.unit.startsWith("積分法")) return "積分法";
  if (question.unit.startsWith("平面ベクトル")) return "平面ベクトル";
  if (question.unit.startsWith("空間ベクトル")) return "空間ベクトル";
  if (question.unit.startsWith("複素数平面")) return "複素数平面";
  if (question.unit.startsWith("式と曲線")) return "式と曲線";
  if (question.unit.startsWith("集合と命題")) return "集合と命題";
  if (question.unit.startsWith("2次関数")) return "2次関数";
  if (question.unit.startsWith("図形と計量")) return "図形と計量";
  if (question.unit.startsWith("データの分析")) return "データの分析";
  if (question.unit.startsWith("場合の数と確率")) return "場合の数と確率";
  if (question.unit.startsWith("図形の性質")) return "図形の性質";
  if (question.unit.startsWith("数学と人間の活動")) return "数学と人間の活動";
  return "数と式";
}

function mathBuildExpressionQuestion(difficulty, index) {
  const types = difficulty === "basic"
    ? ["expand", "factor", "radical", "absolute", "inequality"]
    : ["expand", "factor", "radical", "absolute", "inequality", "quadratic"];
  const type = types[index % types.length];
  const level = difficulty;

  if (type === "expand") {
    let a, b, c, d;
    if (level === "basic") {
      a = 1; b = mathRandomInt(1, 5); c = 1; d = mathRandomInt(1, 5);
    } else if (level === "standard") {
      a = 1; b = mathRandomInt(-6, 6) || 2; c = 1; d = mathRandomInt(-6, 6) || -3;
    } else {
      a = mathRandomInt(2, 6); b = mathRandomInt(-12, 12) || 5;
      c = mathRandomInt(2, 6); d = mathRandomInt(-12, 12) || -4;
    }
    const A = a * c, B = a * d + b * c, C = b * d;
    const answer = mathFormatPolynomial(A, B, C);
    const signed = n => (n < 0 ? "- " : "+ ") + Math.abs(n);
    const leftFactor = (a === 1 ? "x" : a + "x") + " " + signed(b);
    const rightFactor = (c === 1 ? "x" : c + "x") + " " + signed(d);
    return {
      prompt: "次の式を展開せよ。\n(" + leftFactor + ")(" + rightFactor + ")",
      answers: [answer],
      explanation: "分配法則で各項を掛ける。\n" + A + "x² + (" + B + ")x + (" + C + ") = " + answer + "。",
      unit: "数と式｜展開・因数分解", type
    };
  }

  if (type === "factor") {
    let a, b, c, d;
    if (level === "basic") {
      a = 1; c = 1; b = mathRandomInt(1, 6); d = mathRandomInt(1, 6);
    } else if (level === "standard") {
      a = 1; c = 1; b = mathRandomInt(-6, 6) || 2; d = mathRandomInt(-6, 6) || -3;
    } else {
      a = mathRandomInt(2, 6); c = mathRandomInt(2, 5);
      b = mathRandomInt(-10, 10) || 3; d = mathRandomInt(-10, 10) || -4;
    }
    const A = a * c, B = a * d + b * c, C = b * d;
    const expression = mathFormatPolynomial(A, B, C);
    const makeFactor = (p, q) => "(" + (p === 1 ? "x" : p + "x") + (q < 0 ? "-" : "+") + Math.abs(q) + ")";
    const factor = makeFactor(a, b) + makeFactor(c, d);
    const reverseFactor = makeFactor(c, d) + makeFactor(a, b);
    return {
      prompt: "次の式を因数分解せよ。\n" + expression,
      answers: [factor, reverseFactor],
      explanation: "展開したときに " + expression + " となる2つの一次式を見つける。\n" + expression + " = " + factor + "。",
      unit: "数と式｜展開・因数分解", type
    };
  }

  if (type === "quadratic") {
    const firstRoot = mathRandomInt(-8, difficulty === "advanced" ? 12 : 8);
    let secondRoot = mathRandomInt(-8, difficulty === "advanced" ? 12 : 8);
    while (secondRoot === firstRoot) secondRoot = mathRandomInt(-8, difficulty === "advanced" ? 12 : 8);
    const a = difficulty === "advanced" ? mathRandomInt(2, 6) : 1;
    const b = -a * (firstRoot + secondRoot);
    const c = a * firstRoot * secondRoot;
    const expression = mathFormatPolynomial(a, b, c);
    const roots = [firstRoot, secondRoot].sort((left, right) => left - right);
    const answer = roots.join(",");
    const firstFactor = (a === 1 ? "x" : a + "x") +
      (firstRoot < 0 ? "+" + Math.abs(firstRoot) : firstRoot > 0 ? "-" + firstRoot : "");
    const secondFactor = "x" +
      (secondRoot < 0 ? "+" + Math.abs(secondRoot) : secondRoot > 0 ? "-" + secondRoot : "");
    const factor = "(" + firstFactor + ")(" + secondFactor + ")";
    return {
      prompt: "次の二次方程式を解け。\n" + expression + " = 0\n解は小さい順に2つ答えること。",
      answers: [answer, "x=" + answer],
      answerType: "roots",
      explanation: "左辺を因数分解すると、\n" + expression + " = " + factor +
        " = 0。\nよって x = " + roots[0] + ", " + roots[1] + "。",
      unit: "数と式｜二次方程式", type
    };
  }

  if (type === "radical") {
    const options = [2, 3, 5, 6, 7, 10, 11, 13];
    const inside = options[mathRandomInt(0, options.length - 1)];
    if (level === "advanced") {
      const firstOutside = mathRandomInt(2, 9);
      const secondOutside = mathRandomInt(2, 9);
      const firstRadicand = firstOutside * firstOutside * inside;
      const secondRadicand = secondOutside * secondOutside * inside;
      const coefficient = firstOutside + secondOutside;
      const answer = coefficient + "√" + inside;
      return {
        prompt: "次の式を簡単にせよ。\n√" + firstRadicand + " + √" + secondRadicand,
        answers: [answer, coefficient + "√(" + inside + ")", coefficient + "sqrt(" + inside + ")"],
        explanation: "それぞれの平方根から平方因子を取り出して同類項をまとめる。\n" +
          firstOutside + "√" + inside + " + " + secondOutside + "√" + inside + " = " + answer + "。",
        unit: "数と式｜実数・平方根", type
      };
    }
    const outside = mathRandomInt(2, level === "standard" ? 7 : 5);
    const radicand = outside * outside * inside;
    const answer = outside + "√" + inside;
    return {
      prompt: "次の平方根を簡単にせよ。\n√" + radicand,
      answers: [answer, outside + "√(" + inside + ")", outside + "sqrt(" + inside + ")"],
      explanation: "平方因子を取り出す。\n√" + radicand + " = √(" + outside + "²×" + inside + ") = " + answer + "。",
      unit: "数と式｜実数・平方根", type
    };
  }

  if (type === "absolute") {
    const center = mathRandomInt(-5, 5);
    const distance = mathRandomInt(1, level === "advanced" ? 10 : level === "standard" ? 7 : 5);
    const multiplier = level === "basic" ? 1 : mathRandomInt(2, 4);
    const offset = -multiplier * center;
    const left = mathFraction(-offset - distance, multiplier);
    const right = mathFraction(-offset + distance, multiplier);
    const expression = (multiplier === 1 ? "" : multiplier) + "x" +
      (offset < 0 ? "-" : "+") + Math.abs(offset);
    return {
      prompt: "方程式 |" + expression + "| = " + distance + " を解け。\n解は小さい順に2つ答えること。",
      answers: ["x=" + left + "," + right, left + "," + right],
      explanation: "絶対値の定義より " + expression + " = " + distance +
        " または " + expression + " = -" + distance + "。\nx = " + left + ", " + right + "。",
      unit: "数と式｜絶対値", type
    };
  }

  const coefficient = mathRandomInt(1, level === "advanced" ? 7 : level === "standard" ? 5 : 3);
  const solution = mathRandomInt(-6, 8);
  const constant = mathRandomInt(-8, 8);
  const rightSide = coefficient * solution + constant;
  const relation = Math.random() < 0.5 ? "<" : ">";
  const negative = level !== "basic" && Math.random() < (level === "advanced" ? 0.65 : 0.35);
  const actualCoefficient = negative ? -coefficient : coefficient;
  const actualRight = negative ? -rightSide : rightSide;
  const actualConstant = negative ? -constant : constant;
  const actualRelation = negative ? (relation === "<" ? ">" : "<") : relation;
  const term = (actualConstant >= 0 ? "+ " : "- ") + Math.abs(actualConstant);
  const coefficientText = actualCoefficient === 1 ? "x" :
    actualCoefficient === -1 ? "-x" : actualCoefficient + "x";
  const answer = "x" + relation + solution;
  return {
    prompt: "次の不等式を解け。\n" + coefficientText + " " + term + " " + actualRelation + " " + actualRight,
    answers: [answer],
    explanation: "両辺から定数項を移項し、x の係数で割る。\n係数が" +
      (actualCoefficient < 0 ? "負" : "正") + "なので、不等号の向き" +
      (actualCoefficient < 0 ? "を逆にして" : "は変えずに") + "、" + answer + "。",
    unit: "数と式｜一次不等式", type
  };
}

function mathNormalizeAnswer(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\s　]/g, "")
    .replace(/[０-９]/g, char => String.fromCharCode(char.charCodeAt(0) - 0xFEE0))
    .replace(/ｘ/g, "x")
    .replace(/×/g, "*")
    .replace(/[＋]/g, "+")
    .replace(/[－−]/g, "-")
    .replace(/[＝]/g, "=")
    .replace(/[、，]/g, ",")
    .replace(/²/g, "^2")
    .replace(/√\(/g, "sqrt(")
    .replace(/√/g, "sqrt")
    .replace(/\*/g, "")
    .replace(/^x=/, "");
}

function mathParsePolynomial(value) {
  const source = mathNormalizeAnswer(value).replace(/=/g, "");
  if (!source || /[^0-9x^+./-]/.test(source)) return null;

  const coefficients = [0, 0, 0];
  const tokenPattern = /([+-]?)(?:(\d+(?:\/\d+)?)?\*?x(?:\^([0-2]))?|(\d+(?:\/\d+)?))/gy;
  let position = 0;

  while (position < source.length) {
    tokenPattern.lastIndex = position;
    const match = tokenPattern.exec(source);
    if (!match || match[0].length === 0) return null;
    const sign = match[1] === "-" ? -1 : 1;
    if (match[4] !== undefined) {
      const parts = match[4].split("/");
      const number = parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(parts[0]);
      coefficients[2] += sign * number;
    } else {
      const parts = (match[2] || "1").split("/");
      const coefficient = parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(parts[0]);
      const power = match[3] === undefined ? 1 : Number(match[3]);
      coefficients[2 - power] += sign * coefficient;
    }
    position = tokenPattern.lastIndex;
  }

  if (coefficients.some(number => !Number.isFinite(number))) return null;
  return coefficients.map(number => Math.round(number * 1e8) / 1e8);
}

function mathParseSetAnswer(value) {
  const source = String(value ?? "").trim()
    .replace(/[０-９]/g, character =>
      String.fromCharCode(character.charCodeAt(0) - 0xFEE0)
    )
    .replace(/[{}［］\[\]（）()]/g, "")
    .replace(/[、，]/g, ",")
    .replace(/\s/g, "");
  if (["∅", "空集合", ""].includes(source)) return [];
  if (!/^-?\d+(?:,-?\d+)*$/.test(source)) return null;
  const values = source.split(",").map(Number);
  if (values.some(value => !Number.isSafeInteger(value))) return null;
  return [...new Set(values)].sort((a, b) => a - b);
}

function mathParseRootAnswer(value) {
  const source = String(value ?? "")
    .replace(/[０-９]/g, character =>
      String.fromCharCode(character.charCodeAt(0) - 0xFEE0)
    )
    .replace(/[\s　]/g, "")
    .replace(/[、，]/g, ",")
    .replace(/x=/gi, "");
  if (!/^-?\d+,-?\d+$/.test(source)) return null;
  const roots = source.split(",").map(Number);
  if (roots.some(root => !Number.isSafeInteger(root))) return null;
  return roots.sort((left, right) => left - right);
}

function mathNormalizeTruth(value) {
  const source = String(value ?? "").trim().toLowerCase();
  if (["真", "true", "○", "〇", "正しい", "yes"].includes(source)) return "true";
  if (["偽", "false", "×", "誤り", "no"].includes(source)) return "false";
  return source;
}

function mathIsCorrect(input, acceptedAnswers, question = null) {
  const normalized = mathNormalizeAnswer(input);
  if (!normalized) return false;

  if (question?.answerType === "set") {
    const actual = mathParseSetAnswer(input);
    if (!actual) return false;
    return acceptedAnswers.some(answer => {
      const expected = mathParseSetAnswer(answer);
      return expected && actual.length === expected.length &&
        actual.every((value, index) => value === expected[index]);
    });
  }

  if (question?.answerType === "roots") {
    const actual = mathParseRootAnswer(input);
    if (!actual) return false;
    return acceptedAnswers.some(answer => {
      const expected = mathParseRootAnswer(answer);
      return expected && actual[0] === expected[0] && actual[1] === expected[1];
    });
  }

  if (question?.answerType === "truth") {
    return acceptedAnswers.some(answer =>
      mathNormalizeTruth(input) === mathNormalizeTruth(answer)
    );
  }

  if (acceptedAnswers.some(answer => normalized === mathNormalizeAnswer(answer))) return true;

  const inputPolynomial = mathParsePolynomial(input);
  if (!inputPolynomial) return false;
  return acceptedAnswers.some(answer => {
    const expected = mathParsePolynomial(answer);
    return expected && inputPolynomial.every((value, index) =>
      Math.abs(value - expected[index]) < 1e-8
    );
  });
}

function startMathExercise() {
  exerciseReturnView = "instant-settings-view";
  const selectedUnits = [...document.querySelectorAll('input[name="math-unit"]:checked')]
    .map(input => input.value);
  const count = Number(document.getElementById("math-question-count").value);
  const difficulties = [...document.querySelectorAll('input[name="math-difficulty"]:checked')]
    .map(input => input.value);
  const mode = document.querySelector('input[name="math-exercise-mode"]:checked')?.value;

  if (selectedUnits.length === 0) {
    alert("数学の単元を1つ以上選択してください。");
    return;
  }
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    alert("出題数は1〜100問で設定してください。");
    return;
  }
  if (difficulties.length === 0) {
    alert("難易度を1つ以上選択してください。");
    return;
  }
  if (mode === "unit" && selectedUnits.length !== 1) {
    alert("単元別問題演習では、単元を1つだけ選択してください。");
    return;
  }
  if (selectedUnits.some(unit => !["math1-expression", "math1-sets", "math1-quadratic", "math1-trigonometry", "math1-data-analysis", "mathA-counting-probability", "mathA-geometry", "mathA-human-activities", "math2-expression-proof", "math2-complex-equations", "use strict";

// ===================================
// MY STUDY 数学問題生成・一括採点
// 対応：数学Ⅰ・数学Aの全単元
// ===================================

let mathCurrentQuestions = [];
let mathStartedAt = null;
let mathLastSettings = null;
let mathReviewMode = false;
let mathSpacedReviewMode = false;
let mathSpacedReviewId = null;
let mathReviewDescription = "";
let mathActiveQuestionIndex = null;
let mathActiveQuestionStartedAt = null;
let mathPausedQuestionIndex = null;
let mathTimerDisplayInterval = null;

function getMathTotalAnswerMilliseconds() {
  return mathCurrentQuestions.reduce((total, question) =>
    total + (question.answerDurationMs || 0), 0
  ) + (mathActiveQuestionIndex !== null && mathActiveQuestionStartedAt !== null
    ? Date.now() - mathActiveQuestionStartedAt
    : 0);
}

function updateMathTimerDisplay() {
  const display = document.getElementById("math-elapsed-time");
  if (!display) return;
  const seconds = Math.floor(getMathTotalAnswerMilliseconds() / 1000);
  const minutes = Math.floor(seconds / 60);
  display.textContent = mathActiveQuestionIndex === null
    ? `解答時間：${minutes}分${seconds % 60}秒`
    : `計測中｜合計 ${minutes}分${seconds % 60}秒`;
}

function pauseMathQuestionTimer() {
  if (mathActiveQuestionIndex === null || mathActiveQuestionStartedAt === null) return;
  const question = mathCurrentQuestions[mathActiveQuestionIndex];
  if (question) {
    question.answerDurationMs = (question.answerDurationMs || 0) +
      (Date.now() - mathActiveQuestionStartedAt);
  }
  mathPausedQuestionIndex = mathActiveQuestionIndex;
  mathActiveQuestionIndex = null;
  mathActiveQuestionStartedAt = null;
  updateMathTimerDisplay();
}

function resumeMathQuestionTimer() {
  if (mathPausedQuestionIndex === null) return;
  const index = mathPausedQuestionIndex;
  mathPausedQuestionIndex = null;
  const input = document.querySelector(`#math-question-list input[data-index="${index}"]`);
  if (input) {
    input.focus();
    if (mathActiveQuestionIndex !== index) startMathQuestionTimer(index);
  } else {
    startMathQuestionTimer(index);
  }
}

function stopMathQuestionTimer() {
  pauseMathQuestionTimer();
  mathPausedQuestionIndex = null;
  if (mathTimerDisplayInterval !== null) {
    clearInterval(mathTimerDisplayInterval);
    mathTimerDisplayInterval = null;
  }
}

function startMathQuestionTimer(index) {
  if (mathActiveQuestionIndex !== null) pauseMathQuestionTimer();
  mathPausedQuestionIndex = null;
  mathActiveQuestionIndex = index;
  mathActiveQuestionStartedAt = Date.now();
  updateMathTimerDisplay();
}

const mathRandomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

function mathShuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function mathGcd(a, b) {
  while (b !== 0) [a, b] = [b, a % b];
  return Math.abs(a);
}

function mathFraction(numerator, denominator) {
  const sign = denominator < 0 ? -1 : 1;
  const gcd = mathGcd(numerator, denominator);
  const n = numerator / gcd * sign;
  const d = Math.abs(denominator / gcd);
  return d === 1 ? String(n) : `${n}/${d}`;
}

function mathFormatPolynomial(a, b, c) {
  const terms = [];
  const addTerm = (coefficient, variable) => {
    if (coefficient === 0) return;
    const sign = coefficient < 0 ? "-" : "+";
    const absolute = Math.abs(coefficient);
    const value = variable ? (absolute === 1 ? "" : absolute) + variable : String(absolute);
    if (terms.length === 0) terms.push((coefficient < 0 ? "-" : "") + value);
    else terms.push(" " + sign + " " + value);
  };
  addTerm(a, "x^2");
  addTerm(b, "x");
  addTerm(c, "");
  return terms.join("") || "0";
}

function mathFormatXMinus(value) {
  if (value < 0) return "x + " + Math.abs(value);
  if (value > 0) return "x − " + value;
  return "x";
}
function mathFormatRootFactor(root) {
  return "(" + mathFormatXMinus(root) + ")";
}
function mathBuildSetQuestion(difficulty, index) {
  const levelSize = difficulty === "basic" ? 5 : difficulty === "standard" ? 7 : 9;
  const universe = Array.from({ length: levelSize }, (_, i) => i + 1);
  const probability = difficulty === "basic" ? 0.45 : difficulty === "standard" ? 0.5 : 0.55;
  const A = universe.filter(() => Math.random() < probability);
  const B = universe.filter(() => Math.random() < probability);
  const setText = values => "{" + [...values].sort((a, b) => a - b).join(", ") + "}";
  const intersection = (left, right) => left.filter(value => right.includes(value));
  const union = (left, right) => [...new Set([...left, ...right])];
  const difference = (left, right) => left.filter(value => !right.includes(value));
  const complement = values => difference(universe, values);
  const type = index % 7;

  if (difficulty !== "basic" && type < 5) {
    const C = universe.filter(() => Math.random() < (difficulty === "advanced" ? 0.5 : 0.45));
    let answer;
    let expression;
    if (difficulty === "standard") {
      if (type % 3 === 0) {
        answer = union(A, intersection(B, C));
        expression = "A ∪ (B ∩ C)";
      } else if (type % 3 === 1) {
        answer = union(difference(A, B), C);
        expression = "(A \\ B) ∪ C";
      } else {
        answer = intersection(union(A, B), C);
        expression = "(A ∪ B) ∩ C";
      }
    } else {
      if (type % 3 === 0) {
        answer = intersection(union(A, B), complement(C));
        expression = "(A ∪ B) ∩ C の補集合";
      } else if (type % 3 === 1) {
        answer = difference(A, intersection(B, C));
        expression = "A \\ (B ∩ C)";
      } else {
        answer = union(intersection(A, B), difference(C, A));
        expression = "(A ∩ B) ∪ (C \\ A)";
      }
    }
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) +
        "、B = " + setText(B) + "、C = " + setText(C) +
        " のとき、次の集合を求めよ。\n" + expression,
      answers: [setText(answer)], answerType: "set",
      explanation: "かっこの内側から順に集合の演算を行う。\n" +
        expression + " = " + setText(answer) + "。",
      unit: "集合と命題｜複合的な集合の演算", type: "set-composite"
    };
  }

  if (type === 0) {
    const answer = union(A, B);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、A ∪ B を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "和集合は、AまたはBの少なくとも一方に属する要素全体。\nA ∪ B = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-union"
    };
  }
  if (type === 1) {
    const answer = intersection(A, B);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、A ∩ B を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "共通部分は、AとBの両方に属する要素全体。\nA ∩ B = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-intersection"
    };
  }
  if (type === 2) {
    const answer = difference(A, B);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、A \\ B を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "A \\ B は、Aに属しBには属さない要素全体。\nA \\ B = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-difference"
    };
  }
  if (type === 3) {
    const answer = complement(A);
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) +
        " のとき、A の補集合を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "補集合は、全体集合Uに属しAには属さない要素全体。\nAの補集合 = " + setText(answer) + "。",
      unit: "集合と命題｜集合の演算", type: "set-complement"
    };
  }
  if (type === 4) {
    const answer = type === 4 ? complement(union(A, B)) : complement(intersection(A, B));
    const expression = type === 4 ? "(A ∪ B) の補集合" : "(A ∩ B) の補集合";
    return {
      prompt: "全体集合 U = " + setText(universe) + "、\nA = " + setText(A) + "、B = " + setText(B) +
        " のとき、" + expression + "を求めよ。",
      answers: [setText(answer)], answerType: "set",
      explanation: "全体集合Uの要素から、指定された集合に属する要素を除く。\n答えは " + setText(answer) + "。",
      unit: "集合と命題｜ド・モルガンの法則", type: "set-de-morgan"
    };
  }
  if (type === 5) {
    const right = B.length && B.length < universe.length ? B : universe.slice(0, -1);
    const left = index % 2 === 0
      ? right.filter(() => Math.random() < 0.7)
      : union(right, [universe.find(value => !right.includes(value))]);
    const actual = left.every(value => right.includes(value));
    return {
      prompt: "A = " + setText(left) + "、B = " + setText(right) +
        " とする。命題「A ⊆ B」は真か偽か。",
      answers: [actual ? "真" : "偽"], answerType: "truth",
      explanation: actual
        ? "Aのすべての要素がBにも含まれているため、A ⊆ B は真。"
        : "AにBには含まれない要素があるため、A ⊆ B は偽。",
      unit: "集合と命題｜部分集合", type: "subset-check"
    };
  }

  const propositionType = mathRandomInt(0, 6);
  const multiple = difficulty === "advanced" ? 24 : difficulty === "standard" ? 10 : 6;
  const divisor = difficulty === "advanced" ? 6 : difficulty === "standard" ? 5 : 3;
  const base = "nが" + multiple + "の倍数ならば、nは" + divisor + "の倍数である";
  const variants = [
    { name: "もとの命題", statement: base, truth: true,
      explanation: multiple + "の倍数は必ず" + divisor + "の倍数なので、命題は真。" },
    { name: "逆", statement: "nが" + divisor + "の倍数ならば、nは" + multiple + "の倍数である", truth: false,
      explanation: "n = " + divisor + " は" + divisor + "の倍数だが" + multiple + "の倍数ではないため、偽。" },
    { name: "裏", statement: "nが" + multiple + "の倍数でないならば、nは" + divisor + "の倍数でない", truth: false,
      explanation: "n = " + divisor + " は" + multiple + "の倍数ではないが" + divisor + "の倍数なので、偽。" },
    { name: "対偶", statement: "nが" + divisor + "の倍数でないならば、nは" + multiple + "の倍数でない", truth: true,
      explanation: "もとの命題と対偶は真偽が一致するため、真。" },
    { name: "十分条件", statement: "「nが" + multiple + "の倍数である」は「nが" + divisor + "の倍数である」ための十分条件である", truth: true,
      explanation: multiple + "の倍数なら必ず" + divisor + "の倍数になるため、十分条件である。" },
    { name: "必要条件", statement: "「nが" + multiple + "の倍数である」は「nが" + divisor + "の倍数である」ための必要条件である", truth: false,
      explanation: divisor + "の倍数でも" + multiple + "の倍数とは限らないため、必要条件ではない。" },
    { name: "必要十分条件", statement: "「nが" + multiple + "の倍数である」は「nが" + divisor + "の倍数である」ための必要十分条件である", truth: false,
      explanation: "十分条件ではあるが、必要条件ではないため、必要十分条件ではない。" }
  ];
  const selected = variants[propositionType];
  return {
    prompt: propositionType >= 4
      ? "P：nが" + multiple + "の倍数である、Q：nが" + divisor + "の倍数である。\n次の記述は正しいか。\n" + selected.statement
      : "命題「" + base + "」について、次の命題は真か偽か。\n" +
        selected.name + "：「" + selected.statement + "」",
    answers: [selected.truth ? "真" : "偽"], answerType: "truth",
    explanation: selected.explanation,
    unit: propositionType >= 4
      ? "集合と命題｜必要十分条件"
      : "集合と命題｜命題の逆・裏・対偶",
    type: "proposition-" + selected.name
  };
}


// 出題モード別の追加パターン
function mathBuildExpressionQuestionV2(level,index,mode){
  const lists={
    mixed:{basic:["add","expand","radical","inequality","common","absolute","subtract","compare"],standard:["multiply","expand2","factor","radical2","negative","absolute","difference","value"],advanced:["group","substitution","parameter","radical2","factor","value","absolute","compare"]},
    unit:{basic:["expand","common","add","inequality","radical","subtract","absolute","difference"],standard:["factor","expand2","multiply","negative","radical2","value","difference","absolute"],advanced:["group","substitution","parameter","radical2","factor","value","absolute","compare"]}
  };
  const list=lists[mode==="unit"?"unit":"mixed"][level],type=list[index%list.length],r=mathRandomInt;
  const poly=(a,b,c)=>mathFormatPolynomial(a,b,c),sg=n=>n<0?" − "+Math.abs(n):" + "+n,base="数と式｜";
  if(type==="add"||type==="subtract"){
    const p=[r(1,4),r(-6,6),r(-8,8)],q=[r(1,4),r(-6,6),r(-8,8)],s=type==="add"?1:-1,z=p.map((v,i)=>v+s*q[i]),ans=poly(...z);
    return {prompt:"("+poly(...p)+") "+(s>0?"+":"−")+" ("+poly(...q)+") を計算せよ。",answers:[ans],explanation:"同じ次数の項をまとめる。答えは "+ans+"。",unit:base+(s>0?"多項式の加法":"多項式の減法"),type:type};
  }
  if(type==="expand"||type==="expand2"){
    const a=type==="expand"?1:r(2,4),b=r(-6,6)||2,c=type==="expand"?1:r(1,4),d=type==="expand"?b:(r(-6,6)||-3),ans=poly(a*c,a*d+b*c,b*d);
    return {prompt:"("+(a===1?"x":a+"x")+sg(b)+")("+(c===1?"x":c+"x")+sg(d)+") を展開せよ。",answers:[ans],explanation:"分配法則で展開し、同類項をまとめる。答えは "+ans+"。",unit:base+"展開",type:type};
  }
  if(type==="common"||type==="difference"||type==="factor"){
    const a=r(2,8),b=r(1,6);
    if(type==="common"){const ans=a+"x(x+"+b+")";return {prompt:a+"x² + "+(a*b)+"x を因数分解せよ。",answers:[ans],explanation:"共通因数 "+a+"x をくくり出す。答えは "+ans+"。",unit:base+"因数分解・共通因数",type:type};}
    if(type==="difference"){const ans="(x-"+a+")(x+"+a+")";return {prompt:"x² − "+(a*a)+" を因数分解せよ。",answers:[ans,"(x+"+a+")(x-"+a+")"],explanation:"平方の差を利用する。答えは "+ans+"。",unit:base+"因数分解・平方の差",type:type};}
    const ans="(x+"+a+")(x+"+b+")";return {prompt:"x² + "+(a+b)+"x + "+a*b+" を因数分解せよ。",answers:[ans,"(x+"+b+")(x+"+a+")"],explanation:"積が "+a*b+"、和が "+(a+b)+" となる2数を探す。答えは "+ans+"。",unit:base+"因数分解・二次式",type:type};
  }
  if(type==="group"||type==="substitution"){
    const a=r(2,5),b=r(1,5),expr=type==="group"?"x³ + "+a+"x² + "+b+"x + "+a*b:"x⁴ − "+a*a+"x²",ans=type==="group"?"(x+"+a+")(x²+"+b+")":"x²(x-"+a+")(x+"+a+")";
    return {prompt:expr+" を因数分解せよ。",answers:[ans],explanation:"式の形に注目して因数分解する。答えは "+ans+"。",unit:base+"因数分解・工夫",type:type};
  }
  if(type==="radical"||type==="radical2"){
    const d=[2,3,5,6,7,10,11,13][r(0,7)],a=r(2,7),b=r(2,6),ans=type==="radical"?a+"√"+d:(a+b)+"√"+d;
    const prompt=type==="radical"?"√"+(a*a*d)+" を簡単にせよ。":"√"+(a*a*d)+" + √"+(b*b*d)+" を簡単にせよ。";
    return {prompt:prompt,answers:[ans,ans.replace("√","sqrt(")+")",ans.replace("√","√(")+")"],explanation:"平方因子を根号の外に出し、同類項をまとめる。答えは "+ans+"。",unit:base+"実数・平方根",type:type};
  }
  if(type==="parameter"){
    const x0=r(2,6),a=r(2,5),c=r(-5,5),b=a*x0+c;
    return {prompt:"不等式 ax"+sg(c)+" > "+b+" の解が x > "+x0+" となるとき、定数aの値を求めよ。",
      answers:[String(a)],explanation:"境界 x = "+x0+" を代入すると ax"+sg(c)+" = "+b+"。よって a = "+a+"。",
      unit:base+"一次不等式・係数の決定",type:type};
  }
  if(type==="inequality"||type==="negative"){
    const a=r(2,level==="advanced"?8:5),x=r(-6,8),c=r(-8,8),neg=type==="negative",k=neg?-a:a,t=neg?-c:c,rhs=k*x+t,rel=r(0,1)?"<":">",shown=neg?(rel==="<"?">":"<"):rel,ans="x"+rel+x;
    return {prompt:k+"x"+sg(t)+" "+shown+" "+rhs+" を解け。",answers:[ans],explanation:"係数が"+(neg?"負なので不等号を逆にする。":"正なので不等号の向きは変わらない。")+" 答えは "+ans+"。",unit:base+"一次不等式",type:type};
  }
  if(type==="absolute"){
    const x1=r(-8,3),x2=r(4,10),c=x1+x2,d=x2-x1;
    return {prompt:"|2x − "+c+"| = "+d+" を解け。解は小さい順に答えること。",answers:[x1+","+x2,"x="+x1+","+x2],answerType:"roots",explanation:"絶対値の定義から2つの場合に分ける。x = "+x1+", "+x2+"。",unit:base+"実数・絶対値",type:type};
  }
  if(type==="value"){
    const a=r(1,5),b=r(-6,6),c=r(-8,8),x=r(-3,4),ans=a*x*x+b*x+c;
    return {prompt:"P(x) = "+poly(a,b,c)+" のとき、P("+x+") を求めよ。",answers:[String(ans)],explanation:"x = "+x+" を代入して計算する。答えは "+ans+"。",unit:base+"多項式の値",type:type};
  }
  const a=r(2,12),b=r(2,12),rel=a<b?"<":a>b?">":"=";
  return {prompt:"√"+(a*a)+" □ "+b+" の□に入る記号（<、>、=）を答えよ。",answers:[rel],explanation:"√"+(a*a)+" = "+a+" なので、"+a+" と "+b+" を比較する。",unit:base+"実数の大小",type:"compare"};
}

function mathBuildSetQuestionV2(level,index,mode){
  const lists={mixed:{basic:["union","intersection","complement","subset","cardinality","proposition"],standard:["venn","difference","de-morgan","converse","negation","condition"],advanced:["venn-total","composite","counterexample","condition","logic","de-morgan"]},unit:{basic:["set-expression","subset","cardinality","union","complement","intersection"],standard:["venn","difference","de-morgan","converse","negation","condition"],advanced:["composite","venn-total","counterexample","condition","logic","de-morgan"]}};
  const pool=lists[mode==="unit"?"unit":"mixed"][level],type=pool[index%pool.length],U=[1,2,3,4,5,6,7,8,9,10],A=U.filter(()=>Math.random()<.48),B=U.filter(()=>Math.random()<.48),C=U.filter(()=>Math.random()<.48);
  const fmt=x=>"{"+[...x].sort((a,b)=>a-b).join(", ")+"}",uni=(x,y)=>[...new Set([...x,...y])].sort((a,b)=>a-b),inter=(x,y)=>x.filter(v=>y.includes(v)),diff=(x,y)=>x.filter(v=>!y.includes(v)),comp=x=>diff(U,x);
  if(["union","intersection","complement","difference","set-expression"].includes(type)){
    let exp,ans;if(type==="union"){exp="A ∪ B";ans=uni(A,B);}else if(type==="intersection"){exp="A ∩ B";ans=inter(A,B);}else if(type==="complement"){exp="A の補集合";ans=comp(A);}else if(type==="difference"){exp="A \\ B";ans=diff(A,B);}else{exp="(A ∪ B) \\ C";ans=diff(uni(A,B),C);}
    return {prompt:"U = "+fmt(U)+", A = "+fmt(A)+", B = "+fmt(B)+", C = "+fmt(C)+" とする。"+exp+" を求めよ。",answers:[fmt(ans)],answerType:"set",explanation:"集合の演算の定義に従って要素を整理する。答えは "+fmt(ans)+"。",unit:"集合と命題｜集合の演算",type:type};
  }
  if(type==="subset"){const yes=Math.random()<.5,left=yes?[2,4]:[2,7];return {prompt:"A = "+fmt(left)+"、B = {2, 4, 6, 8} とする。A ⊆ B は真か偽か。",answers:[yes?"真":"偽"],answerType:"truth",explanation:yes?"Aのすべての要素がBに含まれる。":"7はBに含まれない。",unit:"集合と命題｜部分集合",type:type};}
  if(type==="cardinality"){const both=inter(A,B).length,ans=A.length+B.length-both;return {prompt:"n(A) = "+A.length+"、n(B) = "+B.length+"、n(A ∩ B) = "+both+" のとき、n(A ∪ B) を求めよ。",answers:[String(ans)],explanation:"n(A ∪ B) = n(A) + n(B) − n(A ∩ B) = "+ans+"。",unit:"集合と命題｜集合の要素数",type:type};}
  if(type==="venn"||type==="venn-total"){const a=mathRandomInt(14,30),b=mathRandomInt(12,28),both=mathRandomInt(3,Math.min(a,b)-1),none=mathRandomInt(2,9),ans=a+b-both+(type==="venn-total"?none:0);return {prompt:type==="venn"?"Aに該当する人は"+a+"人、Bに該当する人は"+b+"人、両方に該当する人は"+both+"人。少なくとも一方に該当する人は何人か。":"Aに該当する人は"+a+"人、Bに該当する人は"+b+"人、両方に該当する人は"+both+"人、どちらにも該当しない人は"+none+"人。全体は何人か。",answers:[String(ans)],explanation:"包除原理より "+a+" + "+b+" − "+both+" = "+(a+b-both)+"人。"+(type==="venn-total"?"該当しない人を加える。":""),unit:"集合と命題｜ベン図",type:type};}
  if(type==="de-morgan"){const e=Math.random()<.5?"(A ∪ B) の補集合 = A の補集合 ∩ B の補集合":"(A ∩ B) の補集合 = A の補集合 ∪ B の補集合";return {prompt:"次の等式は常に成り立つか。真か偽か。\n"+e,answers:["真"],answerType:"truth",explanation:"ド・モルガンの法則より常に成り立つ。",unit:"集合と命題｜ド・モルガンの法則",type:type};}
  if(type==="composite"){const ans=diff(uni(A,B),inter(B,C));return {prompt:"A = "+fmt(A)+"、B = "+fmt(B)+"、C = "+fmt(C)+" とする。(A ∪ B) \\ (B ∩ C) を求めよ。",answers:[fmt(ans)],answerType:"set",explanation:"先にB ∩ Cを求め、その集合をA ∪ Bから除く。答えは "+fmt(ans)+"。",unit:"集合と命題｜複合的な集合の演算",type:type};}
  if(type==="converse"||type==="negation"||type==="counterexample"||type==="proposition"){
    let prompt,answer,explanation;
    if(type==="converse"){const m=mathRandomInt(2,5),k=m*mathRandomInt(2,4);prompt="命題「整数nが"+k+"の倍数ならば、nは"+m+"の倍数である」の逆は真か偽か。";answer="偽";explanation="n = "+m+" は"+m+"の倍数だが"+k+"の倍数ではない。";}
    else if(type==="negation"){prompt="「すべての実数xについて x² ≥ 0」の否定は「ある実数xについて x² < 0」である。この否定の作り方は正しいか。";answer="真";explanation="「すべて」の否定は「ある」、「以上」の否定は「未満」。";}
    else if(type==="counterexample"){prompt="命題「整数nが奇数ならば、n²は偶数である」は真か偽か。";answer="偽";explanation="n = 1 は反例になる。";}
    else{prompt="命題「整数nが12の倍数ならば、nは3の倍数である」は真か偽か。";answer="真";explanation="12の倍数は必ず3の倍数でもある。";}
    return {prompt:prompt,answers:[answer],answerType:"truth",explanation:explanation,unit:"集合と命題｜命題・否定・反例",type:type};
  }
  if(type==="condition"){
    const variant=mathRandomInt(0,3);
    const prompts=[
      "P：x = 2、Q：x² = 4 とする。PはQの十分条件か。",
      "P：x = 2、Q：x² = 4 とする。PはQの必要条件か。",
      "P：x² = 4、Q：x = 2 とする。PはQの必要条件か。",
      "P：x² = 4、Q：x = 2 とする。PはQの十分条件か。"
    ];
    const answer=variant===0||variant===2?"真":"偽";
    const explanations=[
      "x = 2ならx² = 4となるため十分条件である。",
      "x² = 4でもx = −2の場合があるため必要条件ではない。",
      "x = 2なら必ずx² = 4となるため、PはQの必要条件である。",
      "x² = 4にはx = −2も含まれるため、PはQの十分条件ではない。"
    ];
    return {prompt:prompts[variant]+" 真か偽か。",answers:[answer],answerType:"truth",explanation:explanations[variant],unit:"集合と命題｜必要条件・十分条件",type:type};
  }
  return {prompt:"命題「pならばq」が真ならば、その対偶「qでないならばpでない」も真か偽か。",answers:["真"],answerType:"truth",explanation:"命題と対偶の真偽は一致する。",unit:"集合と命題｜命題の対偶",type:"logic"};
}


function mathBuildQuadraticQuestion(level, index, mode) {
  const patterns = {
    mixed: {
      basic: ["axis", "extreme", "value", "solve", "discriminant", "vertex"],
      standard: ["vertex", "inequality", "coefficient", "interval", "discriminant", "solve"],
      advanced: ["tangent", "interval", "coefficient", "inequality", "vertex", "discriminant"]
    },
    unit: {
      basic: ["vertex", "axis", "extreme", "solve", "value", "discriminant", "axis", "vertex"],
      standard: ["complete", "inequality", "coefficient", "interval", "vertex", "discriminant", "solve", "coefficient"],
      advanced: ["tangent", "interval", "coefficient", "inequality", "parameter", "vertex", "discriminant", "interval"]
    }
  };
  const pool = patterns[mode === "unit" ? "unit" : "mixed"][level];
  const type = pool[index % pool.length];
  const r = mathRandomInt;
  const signed = n => n < 0 ? " − " + Math.abs(n) : " + " + n;
  const vertexForm = (a, p, q) =>
    (a === 1 ? "" : a === -1 ? "-" : a) + "(x" +
    (p < 0 ? " + " + Math.abs(p) : p > 0 ? " − " + p : "") + ")²" + signed(q);
  const base = "2次関数｜";

  if (type === "axis" || type === "vertex" || type === "extreme") {
    const a = level === "basic" ? r(1, 3) : (Math.random() < 0.5 ? -1 : 1) * r(1, 3);
    const p = r(-6, 6), q = r(-8, 8), form = vertexForm(a, p, q);
    if (type === "axis") return {
      prompt: "次の2次関数の軸の方程式を求めよ。\ny = " + form,
      answers: ["x=" + p, String(p)],
      explanation: "頂点形式 y = a(x − p)² + q の軸は x = p。したがって x = " + p + "。",
      unit: base + "グラフと軸", type
    };
    if (type === "extreme") return {
      prompt: "次の2次関数の頂点のy座標を求めよ。\ny = " + form,
      answers: [String(q)],
      explanation: "頂点形式から頂点は (" + p + ", " + q + ")。y座標は " + q + "。",
      unit: base + "最大・最小", type
    };
    return {
      prompt: "次の2次関数の頂点の座標を答えよ。x座標、y座標の順にコンマで区切ること。\ny = " + form,
      answers: [p + "," + q], answerType: "roots",
      explanation: "頂点形式から頂点は (" + p + ", " + q + ")。",
      unit: base + "グラフと頂点", type
    };
  }

  if (type === "value") {
    const a = r(1, 4), p = r(-4, 4), q = r(-7, 7), x = p + r(-3, 3);
    const answer = a * (x - p) ** 2 + q;
    return {
      prompt: "f(x) = " + vertexForm(a, p, q) + " のとき、f(" + x + ") の値を求めよ。",
      answers: [String(answer)],
      explanation: "x = " + x + " を代入して計算する。答えは " + answer + "。",
      unit: base + "関数の値", type
    };
  }

  if (type === "solve") {
    const x1 = r(-7, 3), x2 = r(4, 9), a = r(1, 3);
    const b = -a * (x1 + x2), c = a * x1 * x2;
    const expression = mathFormatPolynomial(a, b, c);
    return {
      prompt: "次の2次方程式を解け。解は小さい順に2つ答えること。\n" + expression + " = 0",
      answers: [[x1, x2].sort((m, n) => m - n).join(",")],
      answerType: "roots",
      explanation: "左辺を " + a + mathFormatRootFactor(x1) + mathFormatRootFactor(x2) + " と因数分解できる。よって x = " + x1 + ", " + x2 + "。",
      unit: base + "2次方程式", type
    };
  }

  if (type === "discriminant") {
    const a = r(1, 3), b = r(-8, 8), c = r(-6, 8);
    const d = b * b - 4 * a * c, count = d > 0 ? 2 : d === 0 ? 1 : 0;
    return {
      prompt: "2次関数 y = " + mathFormatPolynomial(a, b, c) + " のグラフとx軸との共有点は何個か。",
      answers: [String(count)],
      explanation: "判別式 D = b² − 4ac = " + d + (d > 0 ? " > 0 なので2個。" : d === 0 ? " = 0 なので1個。" : " < 0 なので0個。"),
      unit: base + "グラフとx軸の位置関係", type
    };
  }

  if (type === "inequality") {
    const x1 = r(-7, 1), x2 = r(x1 + 2, 8);
    const expression = mathFormatPolynomial(1, -(x1 + x2), x1 * x2);
    return {
      prompt: "次の2次不等式を解け。\n" + expression + " < 0",
      answers: [x1 + "<x<" + x2],
      explanation: "左辺は " + mathFormatRootFactor(x1) + mathFormatRootFactor(x2) + "。上に開く放物線がx軸より下にある範囲は2つの解の間。",
      unit: base + "2次不等式", type
    };
  }

  if (type === "coefficient") {
    const p = r(-4, 4), q = r(-6, 6), t = p + r(1, 4), a = r(1, 5);
    const value = a * (t - p) ** 2 + q;
    return {
      prompt: "2次関数 y = a(" + mathFormatXMinus(p) + ")²" + signed(q) + " が点 (" + t + ", " + value + ") を通るとき、定数aを求めよ。",
      answers: [String(a)],
      explanation: "点の座標を代入して整理すると a = " + a + "。",
      unit: base + "2次関数の決定", type
    };
  }

  if (type === "interval") {
    const p = r(-6, 6), q = r(-8, 8);
    const left = p + r(-5, 1), right = p + r(1, 5);
    const minX = p < left ? left : p > right ? right : p;
    const min = (minX - p) ** 2 + q;
    const maxX = Math.abs(left - p) > Math.abs(right - p) ? left : right;
    const max = (maxX - p) ** 2 + q, askMax = Math.random() < 0.5;
    return {
      prompt: "関数 y = (" + mathFormatXMinus(p) + ")²" + signed(q) + " の " + left + " ≤ x ≤ " + right + " における" + (askMax ? "最大値" : "最小値") + "を求めよ。",
      answers: [String(askMax ? max : min)],
      explanation: "頂点と区間の両端での値を比較する。答えは " + (askMax ? max : min) + "。",
      unit: base + "定義域と最大・最小", type
    };
  }

  if (type === "tangent" || type === "parameter") {
    const b = 2 * r(-5, 5), k = b * b / 4;
    return {
      prompt: "2次関数 y = x²" + signed(b) + "x + k のグラフがx軸に接するとき、定数kの値を求めよ。",
      answers: [String(k)],
      explanation: "x軸に接する条件は判別式 D = 0。b² − 4k = 0 より k = " + k + "。",
      unit: base + "判別式と定数の決定", type
    };
  }

  const b = 2 * r(-5, 5), c = r(-8, 8), p = -b / 2, q = c - p * p;
  const vertex = "(x" + (p < 0 ? "+" + Math.abs(p) : p > 0 ? "-" + p : "") + ")²" + signed(q);
  return {
    prompt: "次の2次関数を平方完成せよ。\ny = x²" + signed(b) + "x" + signed(c),
    answers: [vertex],
    explanation: "平方完成すると y = " + vertex + "。",
    unit: base + "平方完成", type: "complete"
  };
}


function mathBuildTrigonometryQuestion(level, index, mode) {
  const pools = {
    mixed: {
      basic: ["ratio", "special", "right", "area", "sine"],
      standard: ["extended", "sine", "cosine", "area", "elevation", "sine"],
      advanced: ["sineSolve", "cosineSolve", "areaReverse", "spatial", "multi"]
    },
    unit: {
      basic: ["ratio", "special", "right", "area", "sine", "ratio", "right"],
      standard: ["extended", "sine", "cosine", "area", "elevation", "sine", "cosine"],
      advanced: ["sineSolve", "cosineSolve", "areaReverse", "spatial", "multi", "cosineSolve"]
    }
  };
  const list = pools[mode === "unit" ? "unit" : "mixed"][level];
  const type = list[index % list.length];
  const base = "図形と計量｜";
  const r = mathRandomInt;
  const ratios = {
    "30": { sin: "1/2", cos: "√3/2", tan: "√3/3" },
    "45": { sin: "√2/2", cos: "√2/2", tan: "1" },
    "60": { sin: "√3/2", cos: "1/2", tan: "√3" },
    "120": { sin: "√3/2", cos: "-1/2", tan: "-√3" },
    "135": { sin: "√2/2", cos: "-√2/2", tan: "-1" },
    "150": { sin: "1/2", cos: "-√3/2", tan: "-√3/3" },
    "210": { sin: "-1/2", cos: "-√3/2", tan: "√3/3" },
    "225": { sin: "-√2/2", cos: "-√2/2", tan: "1" },
    "240": { sin: "-√3/2", cos: "-1/2", tan: "√3" },
    "300": { sin: "-√3/2", cos: "1/2", tan: "-√3" },
    "315": { sin: "-√2/2", cos: "√2/2", tan: "-1" },
    "330": { sin: "-1/2", cos: "√3/2", tan: "-√3/3" }
  };
  const rootAlt = value => value.replace(/√(\d+)/g, "sqrt($1)");

  if (type === "ratio" || type === "special" || type === "extended") {
    const angles = type === "extended"
      ? ["120", "135", "150", "210", "225", "240", "300", "315", "330"]
      : ["30", "45", "60"];
    const angle = angles[r(0, angles.length - 1)];
    const ratio = ["sin", "cos", "tan"][r(0, 2)];
    const answer = ratios[angle][ratio];
    return {
      prompt: "θ = " + angle + "° のとき、" + ratio + " θ の値を求めよ。",
      answers: [answer, rootAlt(answer)],
      explanation: "特殊角の三角比と象限による符号を用いる。答えは " + answer + "。",
      unit: base + (type === "extended" ? "三角比の拡張" : "三角比の基本"), type
    };
  }

  if (type === "right") {
    const v = [
      { a: 3, b: 4, c: 5, ratio: "sin", answer: "3/5", explanation: "対辺/斜辺" },
      { a: 5, b: 12, c: 13, ratio: "cos", answer: "12/13", explanation: "隣辺/斜辺" },
      { a: 8, b: 15, c: 17, ratio: "tan", answer: "8/15", explanation: "対辺/隣辺" }
    ][r(0, 2)];
    return {
      prompt: "直角三角形ABCで、∠C = 90°、AB = " + v.c + "、BC = " + v.a +
        "、CA = " + v.b + " とする。" + v.ratio + " A の値を求めよ。",
      answers: [v.answer],
      explanation: v.ratio + " A = " + v.explanation + " = " + v.answer + "。",
      unit: base + "三角比の定義", type
    };
  }

  if (type === "sine" || type === "sineSolve") {
    const v = [
      { a: 6, A: 30, B: 90, answer: "12" },
      { a: 4, A: 30, B: 60, answer: "4√3" },
      { a: 8, A: 90, B: 30, answer: "4" },
      { a: 6, A: 30, B: 60, answer: "6√3" }
    ][r(0, 3)];
    return {
      prompt: "三角形ABCで、a = " + v.a + "、∠A = " + v.A + "°、∠B = " + v.B +
        "°である。正弦定理を用いて辺bの長さを求めよ。",
      answers: [v.answer, rootAlt(v.answer)],
      explanation: "正弦定理より b = a sin B / sin A。代入して b = " + v.answer + "。",
      unit: base + "正弦定理", type
    };
  }

  if (type === "cosine") {
    const v = [
      { a: 5, b: 5, C: 60, answer: "5" },
      { a: 3, b: 4, C: 90, answer: "5" },
      { a: 5, b: 7, C: 60, answer: "√39" }
    ][r(0, 2)];
    return {
      prompt: "三角形ABCで、a = " + v.a + "、b = " + v.b + "、∠C = " + v.C +
        "°である。余弦定理を用いて辺cの長さを求めよ。",
      answers: [v.answer, rootAlt(v.answer)],
      explanation: "余弦定理 c² = a² + b² − 2ab cos C に代入する。c = " + v.answer + "。",
      unit: base + "余弦定理", type
    };
  }

  if (type === "area") {
    const v = [
      { a: 6, b: 8, C: 30, answer: "12" },
      { a: 5, b: 6, C: 90, answer: "15" },
      { a: 4, b: 10, C: 30, answer: "10" },
      { a: 8, b: 8, C: 60, answer: "16√3" }
    ][r(0, 3)];
    return {
      prompt: "三角形ABCで、辺a = " + v.a + "、辺b = " + v.b + "、その間の角∠C = " + v.C +
        "°である。三角形ABCの面積を求めよ。",
      answers: [v.answer, rootAlt(v.answer)],
      explanation: "面積 S = 1/2 ab sin C に代入する。S = " + v.answer + "。",
      unit: base + "三角形の面積", type
    };
  }

  if (type === "elevation" || type === "spatial") {
    const v = [
      { length: 10, angle: 30, answer: "5", object: "斜面に沿った長さ10 mの道" },
      { length: 8, angle: 30, answer: "4", object: "長さ8 mのはしご" },
      { length: 12, angle: 60, answer: "6√3", object: "長さ12 mのロープ" }
    ][r(0, 2)];
    return {
      prompt: v.object + "が水平面となす角は" + v.angle + "°である。垂直方向の高さを求めよ。",
      answers: [v.answer, rootAlt(v.answer)],
      explanation: "高さ = 斜辺×sin(角度) = " + v.length + "×sin" + v.angle + "° = " + v.answer + " m。",
      unit: base + "空間図形への応用", type
    };
  }

  if (type === "cosineSolve") {
    const v = [
      { a: 5, b: 5, c: 5, angle: 60, shownC: "5" },
      { a: 3, b: 4, c: 5, angle: 90, shownC: "5" },
      { a: 5, b: 5, c: 5 * Math.sqrt(3), angle: 120, shownC: "5√3" }
    ][r(0, 2)];
    return {
      prompt: "三角形ABCで、a = " + v.a + "、b = " + v.b + "、c = " + v.shownC +
        " である。余弦定理を用いて∠Cを求めよ。",
      answers: [String(v.angle)],
      explanation: "cos C = (a² + b² − c²)/(2ab) より、∠C = " + v.angle + "°。",
      unit: base + "余弦定理の応用", type
    };
  }

  if (type === "areaReverse") {
    const v = [
      { area: 12, a: 6, b: 8, answer: "1/2" },
      { area: 15, a: 5, b: 6, answer: "1" },
      { area: 10, a: 4, b: 10, answer: "1/2" }
    ][r(0, 2)];
    return {
      prompt: "三角形ABCの面積が" + v.area + "、辺a = " + v.a + "、辺b = " + v.b +
        "である。∠Cについて sin C の値を求めよ。",
      answers: [v.answer],
      explanation: "S = 1/2 ab sin C より、sin C = 2S/(ab) = " + v.answer + "。",
      unit: base + "面積公式の逆利用", type
    };
  }

  return {
    prompt: "水平な地面上の点から塔の頂点を見上げた角度は30°、塔の頂点までの直線距離は10 mであった。塔の高さを求めよ。",
    answers: ["5"],
    explanation: "sin30° = 高さ/10 より、高さ = 10×1/2 = 5 m。",
    unit: base + "複合的な図形と計量", type: "multi"
  };
}

function mathBuildQuestion(difficulty, index, unit, mode) {
  if (unit === "math2-expression-proof") return mathBuildMath2ExpressionProofQuestion(difficulty, index, mode);
  if (unit === "math2-complex-equations") return mathBuildMath2ComplexEquationsQuestion(difficulty, index, mode);
  if (unit === "math2-coordinate-geometry") return mathBuildMath2CoordinateGeometryQuestion(difficulty, index, mode);
  if (unit === "math2-trigonometry") return mathBuildMath2TrigonometryQuestion(difficulty, index, mode);
  if (unit === "math1-sets") return mathBuildSetQuestionV2(difficulty, index, mode);
  if (unit === "math1-quadratic") return mathBuildQuadraticQuestion(difficulty, index, mode);
  if (unit === "math1-trigonometry") return mathBuildTrigonometryQuestion(difficulty, index, mode);
  if (unit === "math1-data-analysis") return mathBuildDataAnalysisQuestion(difficulty, index, mode);
  if (unit === "mathA-counting-probability") return mathBuildCountingProbabilityQuestion(difficulty, index, mode);
  if (unit === "mathA-geometry") return mathBuildGeometryQuestion(difficulty, index, mode);
  if (unit === "mathA-human-activities") return mathBuildHumanActivitiesQuestion(difficulty, index, mode);
  return mathBuildExpressionQuestionV2(difficulty, index, mode);
}

function mathGetCourseTitle(question) {
  const unit = question.unit || "";
  if (unit.startsWith("式と証明") || unit.startsWith("複素数と方程式") ||
      unit.startsWith("図形と方程式") || unit.startsWith("三角関数") ||
      unit.startsWith("指数関数と対数関数") || unit.startsWith("微分法と積分法")) return "数学Ⅱ";
  if (unit.startsWith("数列") || unit.startsWith("統計的な推測")) return "数学B";
  if (unit.startsWith("関数") || unit.startsWith("極限") ||
      unit.startsWith("微分法") || unit.startsWith("積分法")) return "数学Ⅲ";
  if (unit.startsWith("平面ベクトル") || unit.startsWith("空間ベクトル") ||
      unit.startsWith("複素数平面") || unit.startsWith("式と曲線")) return "数学C";
  return [
    "場合の数と確率",
    "図形の性質",
    "数学と人間の活動"
  ].some(title => unit.startsWith(title)) ? "数学A" : "数学Ⅰ";
}

function mathGetUnitTitle(question) {
  if (question.unit.startsWith("式と証明")) return "式と証明";
  if (question.unit.startsWith("複素数と方程式")) return "複素数と方程式";
  if (question.unit.startsWith("図形と方程式")) return "図形と方程式";
  if (question.unit.startsWith("三角関数")) return "三角関数";
  if (question.unit.startsWith("指数関数と対数関数")) return "指数関数と対数関数";
  if (question.unit.startsWith("微分法と積分法")) return "微分法と積分法";
  if (question.unit.startsWith("数列")) return "数列";
  if (question.unit.startsWith("統計的な推測")) return "統計的な推測";
  if (question.unit.startsWith("関数")) return "関数";
  if (question.unit.startsWith("極限")) return "極限";
  if (question.unit.startsWith("微分法")) return "微分法";
  if (question.unit.startsWith("積分法")) return "積分法";
  if (question.unit.startsWith("平面ベクトル")) return "平面ベクトル";
  if (question.unit.startsWith("空間ベクトル")) return "空間ベクトル";
  if (question.unit.startsWith("複素数平面")) return "複素数平面";
  if (question.unit.startsWith("式と曲線")) return "式と曲線";
  if (question.unit.startsWith("集合と命題")) return "集合と命題";
  if (question.unit.startsWith("2次関数")) return "2次関数";
  if (question.unit.startsWith("図形と計量")) return "図形と計量";
  if (question.unit.startsWith("データの分析")) return "データの分析";
  if (question.unit.startsWith("場合の数と確率")) return "場合の数と確率";
  if (question.unit.startsWith("図形の性質")) return "図形の性質";
  if (question.unit.startsWith("数学と人間の活動")) return "数学と人間の活動";
  return "数と式";
}

function mathBuildExpressionQuestion(difficulty, index) {
  const types = difficulty === "basic"
    ? ["expand", "factor", "radical", "absolute", "inequality"]
    : ["expand", "factor", "radical", "absolute", "inequality", "quadratic"];
  const type = types[index % types.length];
  const level = difficulty;

  if (type === "expand") {
    let a, b, c, d;
    if (level === "basic") {
      a = 1; b = mathRandomInt(1, 5); c = 1; d = mathRandomInt(1, 5);
    } else if (level === "standard") {
      a = 1; b = mathRandomInt(-6, 6) || 2; c = 1; d = mathRandomInt(-6, 6) || -3;
    } else {
      a = mathRandomInt(2, 6); b = mathRandomInt(-12, 12) || 5;
      c = mathRandomInt(2, 6); d = mathRandomInt(-12, 12) || -4;
    }
    const A = a * c, B = a * d + b * c, C = b * d;
    const answer = mathFormatPolynomial(A, B, C);
    const signed = n => (n < 0 ? "- " : "+ ") + Math.abs(n);
    const leftFactor = (a === 1 ? "x" : a + "x") + " " + signed(b);
    const rightFactor = (c === 1 ? "x" : c + "x") + " " + signed(d);
    return {
      prompt: "次の式を展開せよ。\n(" + leftFactor + ")(" + rightFactor + ")",
      answers: [answer],
      explanation: "分配法則で各項を掛ける。\n" + A + "x² + (" + B + ")x + (" + C + ") = " + answer + "。",
      unit: "数と式｜展開・因数分解", type
    };
  }

  if (type === "factor") {
    let a, b, c, d;
    if (level === "basic") {
      a = 1; c = 1; b = mathRandomInt(1, 6); d = mathRandomInt(1, 6);
    } else if (level === "standard") {
      a = 1; c = 1; b = mathRandomInt(-6, 6) || 2; d = mathRandomInt(-6, 6) || -3;
    } else {
      a = mathRandomInt(2, 6); c = mathRandomInt(2, 5);
      b = mathRandomInt(-10, 10) || 3; d = mathRandomInt(-10, 10) || -4;
    }
    const A = a * c, B = a * d + b * c, C = b * d;
    const expression = mathFormatPolynomial(A, B, C);
    const makeFactor = (p, q) => "(" + (p === 1 ? "x" : p + "x") + (q < 0 ? "-" : "+") + Math.abs(q) + ")";
    const factor = makeFactor(a, b) + makeFactor(c, d);
    const reverseFactor = makeFactor(c, d) + makeFactor(a, b);
    return {
      prompt: "次の式を因数分解せよ。\n" + expression,
      answers: [factor, reverseFactor],
      explanation: "展開したときに " + expression + " となる2つの一次式を見つける。\n" + expression + " = " + factor + "。",
      unit: "数と式｜展開・因数分解", type
    };
  }

  if (type === "quadratic") {
    const firstRoot = mathRandomInt(-8, difficulty === "advanced" ? 12 : 8);
    let secondRoot = mathRandomInt(-8, difficulty === "advanced" ? 12 : 8);
    while (secondRoot === firstRoot) secondRoot = mathRandomInt(-8, difficulty === "advanced" ? 12 : 8);
    const a = difficulty === "advanced" ? mathRandomInt(2, 6) : 1;
    const b = -a * (firstRoot + secondRoot);
    const c = a * firstRoot * secondRoot;
    const expression = mathFormatPolynomial(a, b, c);
    const roots = [firstRoot, secondRoot].sort((left, right) => left - right);
    const answer = roots.join(",");
    const firstFactor = (a === 1 ? "x" : a + "x") +
      (firstRoot < 0 ? "+" + Math.abs(firstRoot) : firstRoot > 0 ? "-" + firstRoot : "");
    const secondFactor = "x" +
      (secondRoot < 0 ? "+" + Math.abs(secondRoot) : secondRoot > 0 ? "-" + secondRoot : "");
    const factor = "(" + firstFactor + ")(" + secondFactor + ")";
    return {
      prompt: "次の二次方程式を解け。\n" + expression + " = 0\n解は小さい順に2つ答えること。",
      answers: [answer, "x=" + answer],
      answerType: "roots",
      explanation: "左辺を因数分解すると、\n" + expression + " = " + factor +
        " = 0。\nよって x = " + roots[0] + ", " + roots[1] + "。",
      unit: "数と式｜二次方程式", type
    };
  }

  if (type === "radical") {
    const options = [2, 3, 5, 6, 7, 10, 11, 13];
    const inside = options[mathRandomInt(0, options.length - 1)];
    if (level === "advanced") {
      const firstOutside = mathRandomInt(2, 9);
      const secondOutside = mathRandomInt(2, 9);
      const firstRadicand = firstOutside * firstOutside * inside;
      const secondRadicand = secondOutside * secondOutside * inside;
      const coefficient = firstOutside + secondOutside;
      const answer = coefficient + "√" + inside;
      return {
        prompt: "次の式を簡単にせよ。\n√" + firstRadicand + " + √" + secondRadicand,
        answers: [answer, coefficient + "√(" + inside + ")", coefficient + "sqrt(" + inside + ")"],
        explanation: "それぞれの平方根から平方因子を取り出して同類項をまとめる。\n" +
          firstOutside + "√" + inside + " + " + secondOutside + "√" + inside + " = " + answer + "。",
        unit: "数と式｜実数・平方根", type
      };
    }
    const outside = mathRandomInt(2, level === "standard" ? 7 : 5);
    const radicand = outside * outside * inside;
    const answer = outside + "√" + inside;
    return {
      prompt: "次の平方根を簡単にせよ。\n√" + radicand,
      answers: [answer, outside + "√(" + inside + ")", outside + "sqrt(" + inside + ")"],
      explanation: "平方因子を取り出す。\n√" + radicand + " = √(" + outside + "²×" + inside + ") = " + answer + "。",
      unit: "数と式｜実数・平方根", type
    };
  }

  if (type === "absolute") {
    const center = mathRandomInt(-5, 5);
    const distance = mathRandomInt(1, level === "advanced" ? 10 : level === "standard" ? 7 : 5);
    const multiplier = level === "basic" ? 1 : mathRandomInt(2, 4);
    const offset = -multiplier * center;
    const left = mathFraction(-offset - distance, multiplier);
    const right = mathFraction(-offset + distance, multiplier);
    const expression = (multiplier === 1 ? "" : multiplier) + "x" +
      (offset < 0 ? "-" : "+") + Math.abs(offset);
    return {
      prompt: "方程式 |" + expression + "| = " + distance + " を解け。\n解は小さい順に2つ答えること。",
      answers: ["x=" + left + "," + right, left + "," + right],
      explanation: "絶対値の定義より " + expression + " = " + distance +
        " または " + expression + " = -" + distance + "。\nx = " + left + ", " + right + "。",
      unit: "数と式｜絶対値", type
    };
  }

  const coefficient = mathRandomInt(1, level === "advanced" ? 7 : level === "standard" ? 5 : 3);
  const solution = mathRandomInt(-6, 8);
  const constant = mathRandomInt(-8, 8);
  const rightSide = coefficient * solution + constant;
  const relation = Math.random() < 0.5 ? "<" : ">";
  const negative = level !== "basic" && Math.random() < (level === "advanced" ? 0.65 : 0.35);
  const actualCoefficient = negative ? -coefficient : coefficient;
  const actualRight = negative ? -rightSide : rightSide;
  const actualConstant = negative ? -constant : constant;
  const actualRelation = negative ? (relation === "<" ? ">" : "<") : relation;
  const term = (actualConstant >= 0 ? "+ " : "- ") + Math.abs(actualConstant);
  const coefficientText = actualCoefficient === 1 ? "x" :
    actualCoefficient === -1 ? "-x" : actualCoefficient + "x";
  const answer = "x" + relation + solution;
  return {
    prompt: "次の不等式を解け。\n" + coefficientText + " " + term + " " + actualRelation + " " + actualRight,
    answers: [answer],
    explanation: "両辺から定数項を移項し、x の係数で割る。\n係数が" +
      (actualCoefficient < 0 ? "負" : "正") + "なので、不等号の向き" +
      (actualCoefficient < 0 ? "を逆にして" : "は変えずに") + "、" + answer + "。",
    unit: "数と式｜一次不等式", type
  };
}

function mathNormalizeAnswer(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\s　]/g, "")
    .replace(/[０-９]/g, char => String.fromCharCode(char.charCodeAt(0) - 0xFEE0))
    .replace(/ｘ/g, "x")
    .replace(/×/g, "*")
    .replace(/[＋]/g, "+")
    .replace(/[－−]/g, "-")
    .replace(/[＝]/g, "=")
    .replace(/[、，]/g, ",")
    .replace(/²/g, "^2")
    .replace(/√\(/g, "sqrt(")
    .replace(/√/g, "sqrt")
    .replace(/\*/g, "")
    .replace(/^x=/, "");
}

function mathParsePolynomial(value) {
  const source = mathNormalizeAnswer(value).replace(/=/g, "");
  if (!source || /[^0-9x^+./-]/.test(source)) return null;

  const coefficients = [0, 0, 0];
  const tokenPattern = /([+-]?)(?:(\d+(?:\/\d+)?)?\*?x(?:\^([0-2]))?|(\d+(?:\/\d+)?))/gy;
  let position = 0;

  while (position < source.length) {
    tokenPattern.lastIndex = position;
    const match = tokenPattern.exec(source);
    if (!match || match[0].length === 0) return null;
    const sign = match[1] === "-" ? -1 : 1;
    if (match[4] !== undefined) {
      const parts = match[4].split("/");
      const number = parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(parts[0]);
      coefficients[2] += sign * number;
    } else {
      const parts = (match[2] || "1").split("/");
      const coefficient = parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(parts[0]);
      const power = match[3] === undefined ? 1 : Number(match[3]);
      coefficients[2 - power] += sign * coefficient;
    }
    position = tokenPattern.lastIndex;
  }

  if (coefficients.some(number => !Number.isFinite(number))) return null;
  return coefficients.map(number => Math.round(number * 1e8) / 1e8);
}

function mathParseSetAnswer(value) {
  const source = String(value ?? "").trim()
    .replace(/[０-９]/g, character =>
      String.fromCharCode(character.charCodeAt(0) - 0xFEE0)
    )
    .replace(/[{}［］\[\]（）()]/g, "")
    .replace(/[、，]/g, ",")
    .replace(/\s/g, "");
  if (["∅", "空集合", ""].includes(source)) return [];
  if (!/^-?\d+(?:,-?\d+)*$/.test(source)) return null;
  const values = source.split(",").map(Number);
  if (values.some(value => !Number.isSafeInteger(value))) return null;
  return [...new Set(values)].sort((a, b) => a - b);
}

function mathParseRootAnswer(value) {
  const source = String(value ?? "")
    .replace(/[０-９]/g, character =>
      String.fromCharCode(character.charCodeAt(0) - 0xFEE0)
    )
    .replace(/[\s　]/g, "")
    .replace(/[、，]/g, ",")
    .replace(/x=/gi, "");
  if (!/^-?\d+,-?\d+$/.test(source)) return null;
  const roots = source.split(",").map(Number);
  if (roots.some(root => !Number.isSafeInteger(root))) return null;
  return roots.sort((left, right) => left - right);
}

function mathNormalizeTruth(value) {
  const source = String(value ?? "").trim().toLowerCase();
  if (["真", "true", "○", "〇", "正しい", "yes"].includes(source)) return "true";
  if (["偽", "false", "×", "誤り", "no"].includes(source)) return "false";
  return source;
}

function mathIsCorrect(input, acceptedAnswers, question = null) {
  const normalized = mathNormalizeAnswer(input);
  if (!normalized) return false;

  if (question?.answerType === "set") {
    const actual = mathParseSetAnswer(input);
    if (!actual) return false;
    return acceptedAnswers.some(answer => {
      const expected = mathParseSetAnswer(answer);
      return expected && actual.length === expected.length &&
        actual.every((value, index) => value === expected[index]);
    });
  }

  if (question?.answerType === "roots") {
    const actual = mathParseRootAnswer(input);
    if (!actual) return false;
    return acceptedAnswers.some(answer => {
      const expected = mathParseRootAnswer(answer);
      return expected && actual[0] === expected[0] && actual[1] === expected[1];
    });
  }

  if (question?.answerType === "truth") {
    return acceptedAnswers.some(answer =>
      mathNormalizeTruth(input) === mathNormalizeTruth(answer)
    );
  }

  if (acceptedAnswers.some(answer => normalized === mathNormalizeAnswer(answer))) return true;

  const inputPolynomial = mathParsePolynomial(input);
  if (!inputPolynomial) return false;
  return acceptedAnswers.some(answer => {
    const expected = mathParsePolynomial(answer);
    return expected && inputPolynomial.every((value, index) =>
      Math.abs(value - expected[index]) < 1e-8
    );
  });
}

function startMathExercise() {
  exerciseReturnView = "instant-settings-view";
  const selectedUnits = [...document.querySelectorAll('input[name="math-unit"]:checked')]
    .map(input => input.value);
  const count = Number(document.getElementById("math-question-count").value);
  const difficulties = [...document.querySelectorAll('input[name="math-difficulty"]:checked')]
    .map(input => input.value);
  const mode = document.querySelector('input[name="math-exercise-mode"]:checked')?.value;

  if (selectedUnits.length === 0) {
    alert("数学の単元を1つ以上選択してください。");
    return;
  }
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    alert("出題数は1〜100問で設定してください。");
    return;
  }
  if (difficulties.length === 0) {
    alert("難易度を1つ以上選択してください。");
    return;
  }
  if (mode === "unit" && selectedUnits.length !== 1) {
    alert("単元別問題演習では、単元を1つだけ選択してください。");
    return;
  }
  if (selectedUnits.some(unit => !["math1-expression", "math1-sets", "math1-quadratic", "math1-trigonometry", "math1-data-analysis", "mathA-counting-probability", "mathA-geometry", "mathA-human-activities", "math2-expression-proof", "math2-complex-equations", "math2-coordinate-geometry", "math2-trigonometry"].includes(unit))) {
    alert("選択された単元には、まだ対応していません。");
    return;
  }

  const difficultyOrder = ["basic", "standard", "advanced"];
  const orderedDifficulties = difficultyOrder.filter(level => difficulties.includes(level));
  const baseCount = Math.floor(count / orderedDifficulties.length);
  const remainder = count % orderedDifficulties.length;

  mathLastSettings = { selectedUnits, count, difficulties: orderedDifficulties, mode };
  mathReviewMode = false;
  mathSpacedReviewMode = false;
  mathSpacedReviewId = null;
  mathReviewDescription = "";
  mathCurrentQuestions = [];

  // 難易度をまたいで単元の出題数を均等にする。
  // 1周ごとに単元順をシャッフルし、端数も特定の単元に固定されないようにする。
  const unitSequence = [];
  while (unitSequence.length < count) {
    const shuffledUnits = [...selectedUnits];
    for (let i = shuffledUnits.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledUnits[i], shuffledUnits[j]] = [shuffledUnits[j], shuffledUnits[i]];
    }
    const remaining = count - unitSequence.length;
    unitSequence.push(...shuffledUnits.slice(0, remaining));
  }

  let questionIndex = 0;
  orderedDifficulties.forEach((difficulty, difficultyIndex) => {
    const questionsForLevel = baseCount + (difficultyIndex < remainder ? 1 : 0);
    for (let localIndex = 0; localIndex < questionsForLevel; localIndex++) {
      const selectedUnit = unitSequence[questionIndex];
      const question = mathBuildQuestion(difficulty, localIndex, selectedUnit, mode);
      mathCurrentQuestions.push({
        ...question,
        difficulty,
        userAnswer: "",
        result: null,
        answerDurationMs: 0
      });
      questionIndex++;
    }
  });

  renderMathQuestions();
}

function createMathReviewItem(question, index = 0) {
  return {
    id: `math:${encodeURIComponent(question.prompt)}`,
    type: "math",
    prompt: question.prompt,
    answer: question.answers[0],
    answers: [...question.answers],
    answerType: question.answerType || "expression",
    explanation: question.explanation,
    subject: "数学",
    category: mathGetCourseTitle(question) + "・" + mathGetUnitTitle(question),
    unit: question.unit,
    difficulty: question.difficulty,
    questionNumber: index + 1
  };
}

function startSavedMathReview(item) {
  exerciseReturnView = "review-view";
  const savedAnswers = Array.isArray(item.answers) && item.answers.length
    ? item.answers
    : [item.answer];

  mathLastSettings = null;
  mathReviewMode = true;
  mathReviewDescription = "復習リストから選んだ問題｜解き直し";
  mathCurrentQuestions = [{
    prompt: item.prompt,
    answers: savedAnswers,
    answerType: item.answerType || "expression",
    explanation: item.explanation || "保存時の解説はありません。",
    unit: item.unit || "数と式｜復習問題",
    difficulty: item.difficulty || "basic",
    type: "review",
    userAnswer: "",
    result: null,
    answerDurationMs: 0
  }];

  renderMathQuestions();
  document.getElementById("math-exercise-description").textContent =
    "復習リストから選んだ問題｜解き直し";
}

// 問題文から数値だけを取り除き、出題パターンが同じか判定する。
function startSavedMathUnitReview(items, unitName) {
  if (!Array.isArray(items) || items.length === 0) {
    alert("この単元の復習問題はありません。");
    return;
  }

  exerciseReturnView = "review-view";
  mathLastSettings = null;
  mathReviewMode = true;
  mathReviewDescription = `${unitName}｜復習問題 ${items.length}問`;
  mathCurrentQuestions = items.map(item => ({
    prompt: item.prompt,
    answers: Array.isArray(item.answers) && item.answers.length
      ? [...item.answers]
      : [item.answer],
    answerType: item.answerType || "expression",
    explanation: item.explanation || "保存時の解説はありません。",
    unit: item.unit || `${unitName}｜復習問題`,
    difficulty: item.difficulty || "basic",
    type: "review",
    userAnswer: "",
    result: null,
    answerDurationMs: 0
  }));

  renderMathQuestions();
}

function normalizeMathPromptTemplate(prompt) {
  return String(prompt || "").replace(/[-−]?\d+(?:\.\d+)?/g, "#");
}

function startSimilarMathReview(item) {
  exerciseReturnView = "review-view";
  const originalUnit = String(item.unit || "");
  const unitName = originalUnit.split("｜")[0];
  const unitMap = [
    ["集合と命題", "math1-sets"],
    ["2次関数", "math1-quadratic"],
    ["二次関数", "math1-quadratic"],
    ["図形と計量", "math1-trigonometry"],
    ["データの分析", "math1-data-analysis"],
    ["場合の数と確率", "mathA-counting-probability"],
    ["図形の性質", "mathA-geometry"],
    ["数学と人間の活動", "mathA-human-activities"],
    ["式と証明", "math2-expression-proof"],
    ["複素数と方程式", "math2-complex-equations"],
    ["図形と方程式", "math2-coordinate-geometry"],
    ["三角関数", "math2-trigonometry"],
    ["数と式", "math1-expression"]
  ];
  const selectedUnit = unitMap.find(entry => unitName.startsWith(entry[0]))?.[1];

  if (!selectedUnit || !originalUnit.includes("｜")) {
    alert("この問題の単元・分野を特定できないため、類題を作成できません。");
    return;
  }

  const difficulty = ["basic", "standard", "advanced"].includes(item.difficulty)
    ? item.difficulty
    : "basic";
  const originalTemplate = normalizeMathPromptTemplate(item.prompt);
  let similarQuestion = null;

  // 同じ単元・同じ分野で、問題文の数値だけが異なる候補を探す。
  // 条件に合わない場合は別分野へ切り替えず、生成を中止する。
  for (let attempt = 0; attempt < 1000; attempt++) {
    const candidate = mathBuildQuestion(
      difficulty,
      mathRandomInt(0, 10000),
      selectedUnit,
      "unit"
    );

    if (
      candidate &&
      candidate.unit === originalUnit &&
      normalizeMathPromptTemplate(candidate.prompt) === originalTemplate &&
      candidate.prompt !== item.prompt
    ) {
      similarQuestion = candidate;
      break;
    }
  }

  if (!similarQuestion) {
    alert("同じ分野・同じ形式の類題を作成できませんでした。別の問題でお試しください。");
    return;
  }

  mathLastSettings = null;
  mathReviewMode = true;
  const difficultyLabel = difficulty === "basic" ? "基礎" : difficulty === "standard" ? "標準" : "発展";
  mathReviewDescription = "類題演習｜" + unitName + "・" + difficultyLabel;
  mathCurrentQuestions = [{ ...similarQuestion, difficulty, userAnswer: "", result: null, answerDurationMs: 0 }];
  renderMathQuestions();
}

function renderMathQuestions() {
  const list = document.getElementById("math-question-list");
  list.replaceChildren();

  mathCurrentQuestions.forEach((question, index) => {
    const card = document.createElement("article");
    card.className = "math-question-card";

    const heading = document.createElement("div");
    heading.className = "math-question-heading";
    const number = document.createElement("strong");
    number.textContent = `問 ${index + 1}`;
    const meta = document.createElement("span");
    const difficultyLabels = { basic: "基礎", standard: "標準", advanced: "発展" };
    meta.textContent = `${difficultyLabels[question.difficulty]}｜${question.unit.split("｜")[1]}`;
    heading.append(number, meta);

    const prompt = document.createElement("p");
    prompt.className = "math-question-prompt";
    setMathText(prompt, question.prompt);

    const label = document.createElement("label");
    label.className = "math-answer-label";
    label.textContent = "解答";
    const input = document.createElement("input");
    input.type = "text";
    input.name = `math-answer-${index}`;
    input.autocomplete = "off";
    input.placeholder = "答えを入力";
    input.dataset.index = String(index);
    input.setAttribute("aria-label", `問${index + 1}の解答`);
    input.addEventListener("focus", () => startMathQuestionTimer(index));
    input.addEventListener("blur", () => {
      if (mathActiveQuestionIndex === index) pauseMathQuestionTimer();
    });
    label.appendChild(input);

    card.append(heading, prompt, label);
    list.appendChild(card);
  });

  document.getElementById("math-result-area").hidden = true;
  document.getElementById("math-answer-form").hidden = false;
  const submitButton = document.querySelector("#math-answer-form button[type='submit']");
  if (submitButton) submitButton.disabled = false;
  const unitTitles = [...new Set(mathCurrentQuestions.map(mathGetUnitTitle))];
  const courseTitles = [...new Set(mathCurrentQuestions.map(mathGetCourseTitle))];
  document.getElementById("math-exercise-title").textContent = "数学";
  document.getElementById("math-exercise-description").textContent =
    mathReviewMode
      ? (mathReviewDescription || "復習問題｜解き直し")
      : `${mathCurrentQuestions.length}問｜すべて解答してからまとめて採点`;
  document.getElementById("math-retry-button").hidden = mathReviewMode;
  activeExerciseView = "math-exercise-view";
  mathStartedAt = Date.now();
  mathActiveQuestionIndex = null;
  mathActiveQuestionStartedAt = null;
  mathPausedQuestionIndex = null;
  mathCurrentQuestions.forEach(question => {
    question.answerDurationMs = 0;
  });
  if (mathTimerDisplayInterval !== null) clearInterval(mathTimerDisplayInterval);
  updateMathTimerDisplay();
  mathTimerDisplayInterval = setInterval(updateMathTimerDisplay, 1000);
  showView("math-exercise-view");
}

async function submitMathAnswers(event) {
  event.preventDefault();
  if (!mathCurrentQuestions.length) return;
  if (!confirm("入力した解答をまとめて採点しますか？")) return;

  stopMathQuestionTimer();

  const submitButton = document.querySelector("#math-answer-form button[type='submit']");
  if (submitButton) submitButton.disabled = true;

  const inputs = [...document.querySelectorAll("#math-question-list input")];
  let correctCount = 0;
  let unansweredCount = 0;

  mathCurrentQuestions.forEach((question, index) => {
    const input = inputs[index];
    question.userAnswer = input.value.trim();
    if (!question.userAnswer) {
      question.result = "unanswered";
      unansweredCount++;
    } else if (mathIsCorrect(question.userAnswer, question.answers, question)) {
      question.result = "correct";
      correctCount++;
    } else {
      question.result = "incorrect";
    }
  });

  // すべての数学問題について、最終接触日と復習状況を記録する。
  try {
    await Promise.all(mathCurrentQuestions.map(question => {
      const reviewId = createStableMathReviewId(question);
      return recordSpacedReviewAttempt({
        id: reviewId,
        subject: "数学",
        material: "数学",
        materialId: "builtin-math",
        unit: question.unit || "",
        prompt: question.prompt,
        answer: question.answers?.[0] || "",
        questionData: {
          prompt: question.prompt,
          answers: question.answers,
          explanation: question.explanation,
          unit: question.unit,
          difficulty: question.difficulty
        }
      }, question.result, mathSpacedReviewMode ? "spaced-review" : "practice");
    }));
  } catch (error) {
    console.error("数学の反復学習データを保存できませんでした。", error);
  }
  mathSpacedReviewMode = false;
  mathSpacedReviewId = null;

  // 不正解・未回答の問題を復習リストへ自動保存
  try {
    await Promise.all(
      mathCurrentQuestions
        .map((question, index) => ({ question, index }))
        .filter(({ question }) => question.result !== "correct")
        .map(({ question, index }) =>
          saveReviewItem(createMathReviewItem(question, index), "auto")
        )
    );
  } catch (error) {
    console.error("数学の復習問題を自動保存できませんでした。", error);
  }

  const totalAnswerMilliseconds = getMathTotalAnswerMilliseconds();
  const elapsedSeconds = Math.round(totalAnswerMilliseconds / 1000);
  mathCurrentQuestions.forEach(question => {
    question.answerDurationSeconds = Math.round((question.answerDurationMs || 0) / 100) / 10;
  });
  const incorrectCount = mathCurrentQuestions.length - correctCount - unansweredCount;
  const endedAt = new Date().toISOString();

  const unitNames = [...new Set(mathCurrentQuestions.map(mathGetUnitTitle))];
  const session = {
    startedAt: new Date(mathStartedAt).toISOString(),
    endedAt,
    material: "数学",
    materialId: "builtin-math",
    subject: "数学",
    category: [...new Set(mathCurrentQuestions.map(mathGetCourseTitle))].join("・") + "・" + unitNames.join("・"),
    units: unitNames,
    answeringDurationSeconds: elapsedSeconds,
    durationSeconds: elapsedSeconds,
    status: "completed",
    sessionType: mathReviewMode ? "review" : "practice",
    excludeFromAccuracy: mathReviewMode,
    questionCount: mathCurrentQuestions.length,
    correctCount,
    incorrectCount,
    timeoutCount: unansweredCount,
    questions: mathCurrentQuestions.map((question, index) => ({
      id: `math-${Date.now()}-${index}`,
      word: question.prompt,
      meaning: question.answers[0],
      unit: question.unit,
      result: question.result === "unanswered" ? "timeout" : question.result,
      userAnswer: question.userAnswer,
      difficulty: question.difficulty,
      answerDurationSeconds: question.answerDurationSeconds || 0
    }))
  };

  try {
    await dbReady;
    await addSession(session);
  } catch (error) {
    console.error("数学の学習履歴を保存できませんでした。", error);
    alert("採点は完了しましたが、学習履歴を保存できませんでした。");
  }

  displayMathResults(correctCount, unansweredCount, elapsedSeconds);
}

function displayMathResults(correctCount, unansweredCount, elapsedSeconds) {
  const form = document.getElementById("math-answer-form");
  form.hidden = true;
  const area = document.getElementById("math-result-area");
  area.hidden = false;

  const total = mathCurrentQuestions.length;
  const percent = Math.round(correctCount / total * 100);
  document.getElementById("math-result-score").textContent =
    `${correctCount} / ${total}問正解（正答率 ${percent}%）`;
  document.getElementById("math-result-time").textContent =
    `解答時間：${Math.floor(elapsedSeconds / 60)}分${elapsedSeconds % 60}秒｜未回答：${unansweredCount}問`;
  document.getElementById("math-elapsed-time").textContent = "採点完了";
  document.getElementById("math-retry-button").hidden =
    mathReviewMode || !mathCurrentQuestions.some(question => question.result !== "correct");

  const list = document.getElementById("math-result-list");
  list.replaceChildren();

  mathCurrentQuestions.forEach((question, index) => {
    const card = document.createElement("article");
    card.className = `math-result-card ${question.result}`;

    const title = document.createElement("h3");
    title.textContent = `問 ${index + 1}｜${question.result === "correct" ? "正解" : question.result === "unanswered" ? "未回答" : "不正解"}`;

    const prompt = document.createElement("p");
    setMathText(prompt, question.prompt);

    const answerTime = document.createElement("p");
    answerTime.className = "unit-details";
    answerTime.textContent = `解答時間：${(question.answerDurationSeconds || 0).toFixed(1)}秒`;

    const user = document.createElement("p");
    setMathText(user, `あなたの解答：${question.userAnswer || "（未回答）"}`);

    const answer = document.createElement("p");
    setMathText(answer, `解答例：${question.answers[0]}`);

    const explanation = document.createElement("p");
    setMathText(explanation, `解説：${question.explanation}`);

    const bookmark = document.createElement("button");
    bookmark.type = "button";
    bookmark.className = "review-bookmark-button";
    initializeReviewButton(
      bookmark,
      createMathReviewItem(question, index)
    );

    card.append(title, prompt, answerTime, user, answer, explanation, bookmark);
    list.appendChild(card);
  });

  area.scrollIntoView({ behavior: "smooth", block: "start" });
}

function exitMathExercise() {
  if (document.getElementById("math-answer-form").hidden) {
    returnFromExerciseResult();
    return;
  }
  openExerciseInterrupt();
}


// 単元別問題演習では、単元を1つだけ選択する
function mathIsUnitMode() {
  return document.querySelector('input[name="math-exercise-mode"]:checked')?.value === "unit";
}

function mathKeepSingleSelectedUnit(preferredInput = null) {
  if (!mathIsUnitMode()) return;
  const checked = [...document.querySelectorAll('input[name="math-unit"]:checked')];
  const keep = preferredInput?.checked ? preferredInput : checked[0];
  checked.forEach(input => {
    if (input !== keep) input.checked = false;
  });
}

document.querySelectorAll('input[name="math-exercise-mode"]').forEach(input => {
  input.addEventListener("change", () => mathKeepSingleSelectedUnit());
});

document.querySelectorAll('input[name="math-unit"]').forEach(input => {
  input.addEventListener("change", () => {
    if (input.checked) mathKeepSingleSelectedUnit(input);
  });
});

document.getElementById("math-select-all-units")?.addEventListener("click", () => {
  const mixedMode = document.getElementById("math-mode-mixed");
  if (mixedMode) mixedMode.checked = true;
  document.querySelectorAll('input[name="math-unit"]').forEach(input => {
    if (!input.disabled) input.checked = true;
  });
});

document.getElementById("math-clear-all-units")?.addEventListener("click", () => {
  document.querySelectorAll('input[name="math-unit"]').forEach(input => {
    input.checked = false;
  });
});

document.getElementById("math-answer-form")
  .addEventListener("submit", submitMathAnswers);
document.getElementById("math-exit-button")
  .addEventListener("click", exitMathExercise);
document.getElementById("math-return-button")
  .addEventListener("click", returnToExerciseSettings);
document.getElementById("math-back-settings-button")
  .addEventListener("click", returnFromExerciseResult);
document.getElementById("math-retry-button")
  .addEventListener("click", () => {
    const incorrectQuestions = mathCurrentQuestions.filter(
      question => question.result !== "correct"
    );
    if (incorrectQuestions.length === 0) return;

    mathLastSettings = null;
    mathReviewMode = true;
    mathReviewDescription = "間違えた問題｜解き直し";
    mathCurrentQuestions = incorrectQuestions.map(question => ({
      ...question,
      userAnswer: "",
      result: null,
      answerDurationMs: 0,
      answerDurationSeconds: 0
    }));
    renderMathQuestions();
  });
