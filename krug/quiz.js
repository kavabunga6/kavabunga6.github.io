'use strict'
// A quiz is a regular Flow game. Each group of five nodes contains a question,
// a score effect, two explanations and either a handoff or the final score.
// The editable text lives in the nodes, so exported games need no second copy.
;(()=>{
 const ru=ru=>ru,en=(ru,en)=>en
 const number=(x,max)=>Number.isInteger(x)&&x>=1&&x<=max
 const text=(x,max)=>typeof x==='string'&&x.length<=max
 const label=(x,max)=>text(x,max)&&x.trim()&&!/[\r\n]/.test(x)
 function issue(data,t=ru){
   const problem=(field,message)=>({field,message})
   if(!label(data?.title,64))return problem('title',t('Укажите название викторины до 64 знаков.','Enter a quiz title of up to 64 characters.'))
   if(data.description!==undefined&&!text(data.description,500))return problem('description',t('Сократите описание до 500 знаков.','Shorten the description to 500 characters.'))
   if(data.minPlayers!==undefined&&!number(data.minPlayers,12))return problem('minPlayers',t('Укажите число игроков от 1 до 12.','Choose 1–12 players.'))
   const list=data.questions
   if(!Array.isArray(list)||!number(list.length,30))return problem('questions',t('В викторине должно быть от 1 до 30 вопросов.','Include 1–30 questions.'))
   for(const [index,q] of list.entries()){
     const fail=(field,msg)=>({field,index,message:t('Вопрос ','Question ')+(index+1)+' · '+msg})
     if(!text(q?.question,500)||!q.question.trim())return fail('question',t('Введите текст вопроса до 500 знаков.','Enter a question of up to 500 characters.'))
     if(!Array.isArray(q.answers)||!number(q.answers.length,6)||q.answers.length<2)return fail('answers',t('Нужно от 2 до 6 вариантов ответа.','Add 2–6 answers.'))
     const used=new Set()
     for(const [i,answer] of q.answers.entries()){
       if(!label(answer,64))return fail('answer:'+i,t('Заполните вариант ответа до 64 знаков.','Enter an answer of up to 64 characters.'))
       const key=answer.trim().replace(/\s+/g,' ').toLowerCase()
       if(used.has(key))return fail('answer:'+i,t('Варианты ответа должны различаться.','Answers must be distinct.'))
       used.add(key)
     }
     if(!Number.isInteger(q.correct)||q.correct<0||q.correct>=q.answers.length)return fail('correct',t('Выберите правильный ответ.','Choose the correct answer.'))
     if(q.points!==undefined&&!number(q.points,99))return fail('points',t('Укажите целое число очков от 1 до 99.','Enter a whole number of points from 1 to 99.'))
     if(q.explanation!==undefined&&!text(q.explanation,500))return fail('explanation',t('Сократите пояснение до 500 знаков.','Shorten the explanation to 500 characters.'))
   }
   return null
 }
 // Local drafts allow unfinished fields. Only build() accepts external input.
 function draft({title,description,minPlayers=1,questions},t=ru){
   const lang=t('ru','en')
   const nodes=[]
   questions.forEach(({question,answers,correct,points=1,explanation=''},i)=>{
     const last=i===questions.length-1
     const id=k=>'n'+(5*i+k)
     function node(k,x,y,type,title,text,props){
       nodes.push({id:id(k),x:40+(i%6*4+x)*274,y:40+(Math.floor(i/6)*3+y)*168,type,title,text,...props})
     }
     node(1,0,1,'scene',t('Вопрос ','Question ')+(i+1)+' / '+questions.length+' · +'+(points??'…'),question,
       {mode:'turn',options:answers.map((label,j)=>({label,next:id(j===correct?2:4)}))})
     node(2,1,0,'effect',t('Верный ответ','Correct answer'),'',{action:'add',audience:'turn',stat:0,amount:points,key:'',next:id(3)})
     const feedback={mode:'turn',options:[{label:last?t('Итоги','Results'):t('Следующий вопрос','Next question'),next:id(5)}]}
     node(3,2,0,'scene',t('Верно!','Correct!')+' +'+(points??'…'),explanation,feedback)
     node(4,2,2,'scene',t('Неверно','Incorrect'),t('Правильный ответ — ','The correct answer is ')+(answers[correct]??'')+(explanation?'\n\n'+explanation:''),{...feedback,options:[{...feedback.options[0]}]})
     if(last)node(5,3,1,'end',t('Итоги викторины','Quiz results'),t('Побеждает тот, кто набрал больше очков. При равном счёте победу делят.','The highest score wins. Tied players share victory.'),{victory:'score'})
     else node(5,3,1,'turn',t('Передать ход','Pass the turn'),'',{next:id(6)})
   })
   return {game:'flow',version:1,editorFormat:'quiz',quizLanguage:lang,title,minPlayers,
     description:description??t('Отвечайте по очереди. У каждого вопроса один верный ответ. За него начисляются очки. Побеждает игрок с наибольшим счётом.','Take turns answering. Each question has one correct answer worth points. Highest score wins.'),
     start:'n1',roles:[{name:t('Игрок','Player'),team:'',secret:'',visibility:'all',count:minPlayers}],
     stats:[{name:t('Очки','Points'),value:0}],items:[],cards:[],deal:0,board:{kind:'none',w:5,h:5},bots:'off',nodes}
 }
 function build(data,t=ru){
   const problem=issue(data,t)
   if(problem)throw Error(problem.message)
   return draft(data,t)
 }
 // Open edited or unfamiliar graphs in the full editor. Never regenerate
 // branches if doing so could silently discard a hand-authored change.
 const same=(a,b)=>a===b||!!a&&!!b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&
   Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]))
 const language=p=>p.quizLanguage==='en'?en:ru
 function read(p){
   if(p?.game!=='flow'||p.editorFormat!=='quiz'||p.start!=='n1'||!p.roles?.[0]||!Array.isArray(p.nodes)||!number(p.nodes.length/5,30))return null
   const {title,description,minPlayers,nodes}=p,questions=[]
   for(let i=0;i<nodes.length;i+=5){
     const n=nodes[i],score=nodes[i+1],yes=nodes[i+2]
     if(n?.type!=='scene'||score?.type!=='effect'||yes?.type!=='scene'||!Array.isArray(n.options)||n.options.length<2||n.options.length>6||
       !n.options.every(o=>typeof o?.label==='string')||typeof n.text!=='string'||typeof yes.text!=='string'||score.amount!==null&&!Number.isFinite(score.amount))return null
     const correct=n.options.findIndex(o=>o.next===score.id)
     // -1 is an unfinished draft. It cannot be tested or published.
     questions.push({question:n.text,answers:n.options.map(o=>o.label),correct,points:score.amount,explanation:yes.text})
   }
   const data={title,description,minPlayers,questions}
   return same(nodes,draft(data,language(p)).nodes)?data:null
 }
 globalThis.Quiz=Object.freeze({build,issue,read,draft,language})
})()
