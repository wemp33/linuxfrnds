(() => {
  "use strict";
  const form=document.getElementById("lookupForm");
  const input=document.getElementById("queryInput");
  const pasteButton=document.getElementById("pasteButton");
  const pasteTail=document.getElementById("pasteTail");
  const searchButton=document.getElementById("searchButton");
  const modeHint=document.getElementById("modeHint");
  const status=document.getElementById("statusMessage");
  const results=document.getElementById("resultsSection");
  const threadTitle=document.getElementById("threadTitle");
  const resultHeading=document.getElementById("resultHeading");
  const answer=document.getElementById("answerContent");
  const postDate=document.getElementById("postDate");
  const brand=document.getElementById("brandReset");
  let quizMode=false;
  let pasted=false;
  let busy=false;
  const apiUrl=String(window.LINUXFRNDS_API_URL||"").replace(/\/$/,"");

  function setStatus(message,kind){
    status.textContent=message;
    status.className="status-message"+(kind==="error"?" error":kind==="success"?" success":"");
    status.hidden=!message;
  }
  function setMode(enabled){
    quizMode=enabled;
    pasteButton.classList.toggle("armed",enabled);
    pasteButton.setAttribute("aria-pressed",String(enabled));
    modeHint.innerHTML=enabled?'<b>TRYB: PYTANIE WIELOKROTNEGO WYBORU</b> — wklej treść i naciśnij Enter':'TRYB: <b>POLECENIE BASH</b> — wyjaśnienie działania komendy';
    if(!enabled){pasted=false;pasteTail.textContent="···";}
  }
  function tail3(value){return Array.from(String(value||"").trimEnd()).slice(-3).join("")||"···";}
  function node(tag,className,text){
    const item=document.createElement(tag);
    if(className)item.className=className;
    if(text!==undefined&&text!==null)item.textContent=String(text);
    return item;
  }
  function paragraph(parent,text){if(text)parent.appendChild(node("p","",text));}
  function heading(parent,text){parent.appendChild(node("h3","",text));}
  function warnings(list,parent){
    if(!Array.isArray(list)||!list.length)return;
    heading(parent,"Uwagi i potencjalne pułapki");
    const box=node("div","warning-list");
    const ul=node("ul");
    list.forEach(item=>ul.appendChild(node("li","",item)));
    box.appendChild(ul);
    parent.appendChild(box);
  }
  function renderCommand(data){
    threadTitle.textContent=data.title||"Shell reference";
    resultHeading.textContent="Automatyczne wyjaśnienie polecenia";
    answer.replaceChildren();
    const summary=node("div","correct-answer");
    summary.appendChild(node("b","","W skrócie:"));
    summary.appendChild(document.createTextNode(data.summary||"Brak krótkiego podsumowania."));
    answer.appendChild(summary);
    if(data.explanation){heading(answer,"Co się stanie po uruchomieniu");paragraph(answer,data.explanation);}
    if(Array.isArray(data.steps)&&data.steps.length){
      heading(answer,"Szczegóły działania");
      const ul=node("ul");
      data.steps.forEach(item=>ul.appendChild(node("li","",item)));
      answer.appendChild(ul);
    }
    if(Array.isArray(data.examples)&&data.examples.length){
      heading(answer,"Przykłady");
      data.examples.forEach(example=>{
        const block=node("div","code-example");
        block.appendChild(node("code","",example.command||""));
        if(example.comment)block.appendChild(node("p","",example.comment));
        answer.appendChild(block);
      });
    }
    warnings(data.warnings,answer);
    if(data.confidence_note)answer.appendChild(node("div","answer-meta",data.confidence_note));
  }
  function renderQuiz(data){
    threadTitle.textContent=data.title||"Question review";
    resultHeading.textContent="Automatyczna analiza pytania";
    answer.replaceChildren();
    const correct=Array.isArray(data.correct_options)?data.correct_options:[];
    const summary=node("div","correct-answer");
    summary.appendChild(node("b","","Poprawne odpowiedzi:"));
    summary.appendChild(document.createTextNode(correct.length?correct.join(", "):"nie udało się potwierdzić jednoznacznej odpowiedzi"));
    answer.appendChild(summary);
    if(data.explanation){heading(answer,"Uzasadnienie");paragraph(answer,data.explanation);}
    const reviews=Array.isArray(data.option_reviews)?data.option_reviews:[];
    if(reviews.length){
      heading(answer,"Analiza poszczególnych wariantów");
      const list=node("div","option-list");
      reviews.forEach(item=>{
        const row=node("div","option-row");
        row.appendChild(node("span","option-letter",item.letter||"?"));
        const verdict=item.verdict||"unclear";
        const label=verdict==="correct"?"POPRAWNA":verdict==="incorrect"?"NIEPOPRAWNA":"NIEJASNE";
        row.appendChild(node("span","option-verdict "+verdict,label));
        row.appendChild(node("span","",item.reason||"Brak uzasadnienia."));
        list.appendChild(row);
      });
      answer.appendChild(list);
    }
    warnings(data.warnings,answer);
    if(data.confidence_note)answer.appendChild(node("div","answer-meta",data.confidence_note));
  }
  function validate(data,mode){
    if(!data||typeof data!=="object"||data.mode!==mode)throw new Error("Serwer zwrócił odpowiedź w nieprawidłowym formacie.");
    if(!Array.isArray(data.warnings)||!Array.isArray(data.correct_options)||!Array.isArray(data.option_reviews))throw new Error("Odpowiedź nie spełnia wymaganego formatu danych.");
    if(mode==="command"&&typeof data.summary!=="string")throw new Error("Brak podsumowania polecenia.");
    return data;
  }
  async function submit(event){
    event.preventDefault();
    if(busy)return;
    const text=input.value.trim();
    if(!text){setStatus("Wpisz polecenie lub wklej pytanie.","error");input.focus();return;}
    const mode=quizMode?"quiz":"command";
    if(mode==="quiz"&&!pasted){setStatus("Nie wykryłem wklejenia. Użyj Ctrl+V w polu tekstowym.","error");input.focus();return;}
    if(!apiUrl||apiUrl.includes("YOUR-WORKER-URL")){setStatus("Silnik AI nie jest jeszcze podłączony. Interfejs forum działa, ale backend API wymaga konfiguracji.","error");return;}
    busy=true;searchButton.disabled=true;searchButton.setAttribute("aria-busy","true");
    setStatus("Łączenie z serwerem referencyjnym…");
    try{
      const response=await fetch(apiUrl+"/api/answer",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:mode,text:text})});
      let payload;
      try{payload=await response.json();}catch(e){throw new Error("Serwer zwrócił nieprawidłowy JSON.");}
      if(!response.ok)throw new Error(payload&&payload.error?payload.error:"Błąd serwera ("+response.status+").");
      const data=validate(payload,mode);
      if(mode==="command")renderCommand(data);else renderQuiz(data);
      postDate.textContent=new Intl.DateTimeFormat("pl-PL",{dateStyle:"medium",timeStyle:"short"}).format(new Date());
      results.hidden=false;
      setStatus("Odpowiedź otrzymana. Sprawdź założenia systemowe i ostrzeżenia.","success");
      results.scrollIntoView({behavior:"smooth",block:"start"});
    }catch(error){
      setStatus("Nie udało się uzyskać odpowiedzi: "+(error instanceof Error?error.message:"nieznany błąd połączenia"),"error");
    }finally{
      busy=false;searchButton.disabled=false;searchButton.removeAttribute("aria-busy");
    }
  }
  pasteButton.addEventListener("click",()=>{
    if(busy)return;
    setMode(!quizMode);
    setStatus(quizMode?"Tryb pytania aktywny — wklej treść skrótem Ctrl+V, a następnie naciśnij Enter.":"Tryb polecenia Basha aktywny.");
    input.focus();
  });
  input.addEventListener("paste",event=>{
    if(!quizMode)return;
    const pastedText=event.clipboardData&&event.clipboardData.getData("text");
    if(typeof pastedText!=="string"||!pastedText.trim())return;
    event.preventDefault();
    const start=input.selectionStart===null?input.value.length:input.selectionStart;
    const end=input.selectionEnd===null?input.value.length:input.selectionEnd;
    input.setRangeText(pastedText,start,end,"end");
    pasted=true;
    pasteTail.textContent=tail3(pastedText);
    setStatus("Wklejono pytanie. Końcówka: „"+tail3(pastedText)+"”. Naciśnij Enter, aby przeanalizować warianty.","success");
  });
  form.addEventListener("submit",submit);
  document.querySelectorAll("[data-command]").forEach(button=>{
    button.addEventListener("click",()=>{
      input.value=button.getAttribute("data-command")||"";
      setMode(false);
      setStatus("Przykładowe polecenie dodane do wyszukiwarki.");
      input.focus();
    });
  });
  brand.addEventListener("click",event=>{
    event.preventDefault();
    form.reset();setMode(false);pasteTail.textContent="···";
    results.hidden=true;answer.replaceChildren();
    threadTitle.textContent="Shell reference";
    resultHeading.textContent="Automatyczna notatka referencyjna";
    setStatus("");window.scrollTo({top:0,behavior:"smooth"});input.focus();
  });
  form.addEventListener("reset",()=>setMode(false));
})();