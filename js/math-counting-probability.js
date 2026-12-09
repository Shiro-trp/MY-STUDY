
"use strict";

function mathBuildCountingProbabilityQuestion(level, index, mode) {
  const pools = {
    mixed: {
      basic: ["product", "permutation", "combination", "diceSum", "complement", "committee"],
      standard: ["addition", "independent", "conditional", "repeatedExactly", "repeatedAtLeastOne", "multiset"],
      advanced: ["expectation", "repeatedAtLeastTwo", "conditionalTree", "adjacentPermutation", "combinationProbability", "differentColors"]
    },
    unit: {
      basic: ["product", "permutation", "combination", "diceSum", "complement", "committee", "permutation"],
      standard: ["addition", "independent", "conditional", "repeatedExactly", "repeatedAtLeastOne", "multiset", "conditional"],
      advanced: ["expectation", "repeatedAtLeastTwo", "conditionalTree", "adjacentPermutation", "combinationProbability", "differentColors", "expectation"]
    }
  };
  const list = pools[mode === "unit" ? "unit" : "mixed"][level];
  const type = list[index % list.length];
  const r = mathRandomInt;
  const base = "場合の数と確率｜";
  const gcd = (a,b) => b === 0 ? Math.abs(a) : gcd(b,a%b);
  const frac = (n,d) => {
    const g = gcd(n,d);
    n /= g; d /= g;
    return d === 1 ? String(n) : n + "/" + d;
  };
  const choose = (n,k) => {
    if (k < 0 || k > n) return 0;
    k = Math.min(k,n-k);
    let value = 1;
    for (let i=1;i<=k;i++) value = value*(n-k+i)/i;
    return Math.round(value);
  };
  const perm = (n,k) => {
    let value=1;
    for(let i=0;i<k;i++) value *= n-i;
    return value;
  };
  const question = (prompt, answer, explanation, topic) => ({
    prompt, answers:[String(answer)], explanation, unit:base+topic, type
  });

  if (type === "product") {
    const a=r(2,5),b=r(2,5),c=r(2,4),answer=a*b*c;
    return question("上着が"+a+"種類、ズボンが"+b+"種類、靴が"+c+"種類ある。それぞれ1つずつ選ぶとき、組合せは全部で何通りか。",answer,
      "積の法則より "+a+" × "+b+" × "+c+" = "+answer+" 通り。","和の法則・積の法則");
  }
  if (type === "permutation") {
    const n=r(5,8),k=r(2,4),answer=perm(n,k);
    return question("異なる"+n+"人から"+k+"人を選び、順番に並べる方法は何通りあるか。",answer,
      "順列なので "+n+"P"+k+" = "+Array.from({length:k},(_,i)=>n-i).join(" × ")+" = "+answer+" 通り。","順列");
  }
  if (type === "combination") {
    const n=r(6,10),k=r(2,Math.min(4,n-2)),answer=choose(n,k);
    return question("異なる"+n+"人の中から"+k+"人の委員を選ぶ方法は何通りあるか。",answer,
      "順番を区別しない組合せなので "+n+"C"+k+" = "+answer+" 通り。","組合せ");
  }
  if (type === "diceSum") {
    const target=r(5,9),ways=[];
    for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b===target)ways.push([a,b]);
    return question("2個のさいころを同時に投げるとき、目の和が"+target+"になる確率を求めよ。",frac(ways.length,36),
      "全事象は36通り。和が"+target+"になるのは"+ways.length+"通りなので、確率は "+frac(ways.length,36)+"。","場合の数と確率の基本");
  }
  if (type === "complement") {
    const n=r(2,4),answer=frac(6**n-5**n,6**n);
    return question("さいころを"+n+"回投げるとき、少なくとも1回は6が出る確率を求めよ。",answer,
      "余事象「1回も6が出ない」の確率は (5/6)^"+n+"。したがって求める確率は 1 − (5/6)^"+n+" = "+answer+"。","余事象");
  }
  if (type === "committee") {
    const boys=r(4,6),girls=r(3,5),needB=r(1,Math.min(3,boys)),needG=r(1,Math.min(2,girls)),answer=choose(boys,needB)*choose(girls,needG);
    return question("男子"+boys+"人、女子"+girls+"人から、男子"+needB+"人・女子"+needG+"人を選ぶ方法は何通りか。",answer,
      "男子の選び方と女子の選び方を掛けて、"+boys+"C"+needB+" × "+girls+"C"+needG+" = "+answer+" 通り。","組合せと場合の数");
  }
  if (type === "addition") {
    const total=20,a=r(6,10),b=r(6,10),both=r(2,Math.min(a,b)-1),answer=frac(a+b-both,total);
    return question("全体20人のうち、事象Aに当てはまる人は"+a+"人、Bに当てはまる人は"+b+"人、両方に当てはまる人は"+both+"人である。無作為に1人選ぶとき、AまたはBが起こる確率を求めよ。",answer,
      "加法定理より P(A∪B) = P(A)+P(B)−P(A∩B) = ("+a+"+"+b+"−"+both+")/20 = "+answer+"。","確率の加法定理");
  }
  if (type === "independent") {
    const a=r(2,5),b=r(2,4),answer=frac(a*b,5*4);
    return question("事象A、Bは独立で、P(A) = "+frac(a,5)+"、P(B) = "+frac(b,4)+" である。P(A∩B)を求めよ。",answer,
      "独立な事象では P(A∩B) = P(A)P(B)。よって "+frac(a,5)+" × "+frac(b,4)+" = "+answer+"。","独立な試行と確率");
  }
  if (type === "conditional") {
    const red=r(3,6),blue=r(2,5),answer=frac(red-1,red+blue-1);
    return question("赤玉"+red+"個、青玉"+blue+"個が入った袋から、玉を戻さずに2個続けて取り出す。1個目が赤玉だったとき、2個目も赤玉である条件付き確率を求めよ。",answer,
      "1個目が赤玉と分かっているので、残りは赤"+(red-1)+"個、青"+blue+"個。求める確率は "+frac(red-1,red+blue-1)+"。","条件付き確率");
  }
  if (type === "repeatedExactly") {
    const n=3,p=2,k=2,answer=frac(choose(n,k)*p**k*(3-p)**(n-k),3**n);
    return question("成功確率が2/3の独立な試行を3回行う。ちょうど2回成功する確率を求めよ。",answer,
      "二項分布の考え方より 3C2 × (2/3)² × (1/3) = "+answer+"。","反復試行の確率");
  }
  if (type === "repeatedAtLeastOne") {
    const n=r(3,5),den=4,fail=3,answer=frac(den**n-fail**n,den**n);
    return question("成功確率が1/4の独立な試行を"+n+"回行う。少なくとも1回成功する確率を求めよ。",answer,
      "余事象は1回も成功しないこと。その確率は (3/4)^"+n+"。よって求める確率は 1 − (3/4)^"+n+" = "+answer+"。","反復試行と余事象");
  }
  if (type === "multiset") {
    const a=r(2,3),b=r(2,3),c=1,n=a+b+c,answer=perm(n,n)/(perm(a,a)*perm(b,b));
    return question("Aを"+a+"個、Bを"+b+"個、Cを1個並べてできる異なる順列は何通りか。",answer,
      "同じ文字の入れ替えを区別しないので、"+n+"! / ("+a+"! × "+b+"!) = "+answer+" 通り。","同じものを含む順列");
  }
  if (type === "expectation") {
    const values=[0,2,5],weights=[2,2,1],den=5;
    const numerator=values.reduce((sum,v,i)=>sum+v*weights[i],0),answer=frac(numerator,den);
    return question("確率変数Xの値と確率が、X=0のとき2/5、X=2のとき2/5、X=5のとき1/5である。期待値E(X)を求めよ。",answer,
      "期待値は値と確率の積の和。E(X)=0×2/5+2×2/5+5×1/5 = "+answer+"。","期待値");
  }
  if (type === "repeatedAtLeastTwo") {
    const n=4,p=1,q=2,den=3;
    let numerator=0;
    for(let k=2;k<=n;k++)numerator+=choose(n,k)*p**k*q**(n-k);
    const answer=frac(numerator,den**n);
    return question("成功確率が1/3の独立な試行を4回行う。2回以上成功する確率を求めよ。",answer,
      "成功回数が2、3、4回の場合を加える。Σ 4Ck(1/3)^k(2/3)^(4−k) = "+answer+"。","反復試行");
  }
  if (type === "conditionalTree") {
    const pA=frac(1,3),pNotA=frac(2,3),pBgivenA=frac(1,2),pBgivenNotA=frac(1,4),answer=frac(1,3);
    return question("P(A)=1/3、P(B|A)=1/2、P(B|Aの余事象)=1/4である。P(B)を求めよ。",answer,
      "全確率の公式より P(B)=P(A)P(B|A)+P(Aの余事象)P(B|Aの余事象) = 1/3×1/2+2/3×1/4 = 1/3。","条件付き確率と乗法定理");
  }
  if (type === "adjacentPermutation") {
    const n=5,answer=2*perm(4,4);
    return question("A、Bを含む異なる5人が1列に並ぶ。AとBが隣り合う並び方は何通りか。",answer,
      "AとBを1つのまとまりと考えると4個を並べる方法が4!通り。まとまりの中の順序が2通りなので、2×4! = "+answer+" 通り。","条件付きの順列");
  }
  if (type === "combinationProbability") {
    const red=5,blue=3,total=choose(8,2),favorable=choose(5,1)*choose(3,1),answer=frac(favorable,total);
    return question("赤玉5個、青玉3個が入った袋から同時に2個取り出す。赤玉1個、青玉1個となる確率を求めよ。",answer,
      "全体は8C2通り。有利な場合は5C1×3C1通り。よって確率は 15/28。","組合せを用いた確率");
  }
  const red=4,blue=3,answer=frac(red*blue,choose(red+blue,2));
  return question("赤玉4個、青玉3個が入った袋から同時に2個取り出す。赤玉と青玉が1個ずつ出る確率を求めよ。",answer,
    "全体は7C2通り。有利な場合は赤玉4個から1個、青玉3個から1個を選ぶ4C1×3C1通り。よって確率は 12/21 = "+answer+"。","組合せと確率");
}
