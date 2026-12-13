
"use strict";

function mathBuildDataAnalysisQuestion(level, index, mode) {
  const types = {
    basic: ["mean", "median", "mode", "range", "frequency", "meanFromTotal"],
    standard: ["quartile", "iqr", "variance", "standardDeviation", "relativeFrequency", "transformMean"],
    advanced: ["correlation", "missingValue", "transformVariance", "correlationSign", "variance", "iqr"]
  };
  const type = types[level][index % types[level].length], r = mathRandomInt;
  const list = values => values.join("、");
  const sort = values => [...values].sort((a,b) => a-b);
  const median = values => { const a=sort(values),m=Math.floor(a.length/2); return a.length%2?a[m]:(a[m-1]+a[m])/2; };
  const base = "データの分析｜";
  if (type === "mean") {
    const m=r(8,18),d=r(1,3),data=[m-2*d,m-d,m,m+d,m+2*d];
    return {prompt:"次の5個のデータの平均値を求めよ。\n"+list(data),answers:[String(m)],explanation:"平均値は合計を個数で割る。合計は"+5*m+"なので、平均値は"+m+"。",unit:base+"平均値",type};
  }
  if (type === "median") {
    const data=sort(Array.from({length:5},()=>r(1,20))),answer=median(data);
    return {prompt:"次の5個のデータの中央値を求めよ。\n"+list(data),answers:[String(answer)],explanation:"小さい順に並べた中央の値が中央値。答えは"+answer+"。",unit:base+"中央値",type};
  }
  if (type === "mode") {
    const m=r(3,12),data=sort([m,m,m,m,m+2,m+4,m+6]);
    return {prompt:"次のデータの最頻値を求めよ。\n"+list(data),answers:[String(m)],explanation:m+"が最も多く4回現れるため、最頻値は"+m+"。",unit:base+"最頻値",type};
  }
  if (type === "range") {
    const data=sort(Array.from({length:6},()=>r(1,20))),answer=data[5]-data[0];
    return {prompt:"次のデータの範囲を求めよ。\n"+list(data),answers:[String(answer)],explanation:"最大値"+data[5]+"から最小値"+data[0]+"を引く。答えは"+answer+"。",unit:base+"範囲",type};
  }
  if (type === "frequency") {
    const v=r(3,9),data=[v,v,v,v,v+1,v+2,v+3];
    return {prompt:"次のデータにおける"+(v+1)+"の度数を求めよ。\n"+list(data),answers:["1"],explanation:(v+1)+"は1回現れるため度数は1。",unit:base+"度数分布",type};
  }
  if (type === "meanFromTotal") {
    const n=r(5,9),m=r(8,20),total=n*m;
    return {prompt:n+"個のデータの合計が"+total+"である。平均値を求めよ。",answers:[String(m)],explanation:"平均値 = 合計 ÷ 個数 = "+total+" ÷ "+n+" = "+m+"。",unit:base+"平均値",type};
  }
  if (type === "quartile" || type === "iqr") {
    const s=r(1,8),data=Array.from({length:8},(_,i)=>s+2*i),q1=(data[1]+data[2])/2,q3=(data[5]+data[6])/2,answer=type==="quartile"?q1:q3-q1;
    return {prompt:"次の8個のデータについて"+(type==="quartile"?"第1四分位数Q1":"四分位範囲Q3−Q1")+"を求めよ。\n"+list(data),answers:[String(answer)],explanation:"Q1 = "+q1+"、Q3 = "+q3+"。答えは"+answer+"。",unit:base+"四分位数",type};
  }
  if (type === "variance" || type === "standardDeviation") {
    const k=r(1,4),c=r(8,16),data=sort([c-2*k,c-2*k,c+2*k,c+2*k]),variance=4*k*k,answer=type==="standardDeviation"?2*k:variance;
    return {prompt:"次の4個のデータの"+(type==="standardDeviation"?"標準偏差":"分散")+"を求めよ。\n"+list(data)+"\n（分散は偏差の2乗の平均とする。）",answers:[String(answer)],explanation:type==="standardDeviation"
      ? "平均値は"+c+"、分散は"+variance+"。標準偏差は分散の正の平方根なので"+(2*k)+"。"
      : "平均値は"+c+"。偏差の2乗の平均は"+variance+"なので、分散は"+variance+"。",unit:base+"分散・標準偏差",type};
  }
  if (type === "relativeFrequency") {
    const f=r(2,8)*2,answer=f/20;
    return {prompt:"20人のデータで、ある階級の度数は"+f+"人である。相対度数を小数で求めよ。",answers:[String(answer)],explanation:"相対度数 = 度数 ÷ 全体 = "+f+" ÷ 20 = "+answer+"。",unit:base+"相対度数",type};
  }
  if (type === "transformMean") {
    const m=r(4,12),d=r(-5,5)||3,answer=m+d;
    return {prompt:"あるデータの平均値は"+m+"である。各データ"+(d<0?"から"+Math.abs(d)+"を引いた":"に"+d+"を加えた")+"とき、新しい平均値を求めよ。",answers:[String(answer)],explanation:"すべてのデータに同じ数を加えると平均値も同じ数だけ変化する。新しい平均値は"+m+" + ("+d+") = "+answer+"。",unit:base+"データの変換",type};
  }
  if (type === "correlation") {
    const x=[1,2,3,4,5],y=[12,9,8,9,12];
    return {prompt:"次の5組のデータについて相関係数rを求めよ。\n"+x.map((v,i)=>"("+v+", "+y[i]+")").join("、"),answers:["0"],explanation:"xの平均は3、yの平均は10。偏差の積の和が0なので、相関係数は0。",unit:base+"相関係数",type};
  }
  if (type === "missingValue") {
    const known=[r(3,8),r(9,14),r(15,20),r(21,26)],missing=r(8,16),total=known.reduce((s,v)=>s+v,0)+missing,m=total/5;
    return {prompt:"5個のデータの平均値は"+m+"であり、4個は"+list(known)+"である。残り1個を求めよ。",answers:[String(missing)],explanation:"5個の合計から既知の4個の合計を引く。答えは"+missing+"。",unit:base+"平均値からの逆算",type};
  }
  if (type === "transformVariance") {
    const k=r(1,4),variance=4*k*k,a=r(2,4),answer=a*a*variance;
    return {prompt:"あるデータの分散は"+variance+"である。各データを"+a+"倍したとき、新しい分散を求めよ。",answers:[String(answer)],explanation:"データをa倍すると分散はa²倍。答えは"+answer+"。",unit:base+"データの変換",type};
  }
  if (type === "correlationSign") {
    const rv=[-0.85,-0.72,0.68,0.91][r(0,3)],answer=rv>0?"正の相関":"負の相関";
    return {prompt:"相関係数がr = "+rv+"であるとき、相関の向きを答えよ。",answers:[answer],explanation:"相関係数が正なら正の相関、負なら負の相関を表す。",unit:base+"相関係数の解釈",type};
  }
  const s=r(1,8),data=Array.from({length:8},(_,i)=>s+2*i),q1=(data[1]+data[2])/2,q3=(data[5]+data[6])/2;
  return {prompt:"次のデータの四分位範囲を求めよ。\n"+list(data),answers:[String(q3-q1)],explanation:"Q1 = "+q1+"、Q3 = "+q3+"。四分位範囲は"+(q3-q1)+"。",unit:base+"四分位数",type};
}
