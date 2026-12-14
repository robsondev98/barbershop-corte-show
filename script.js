(function(){
  "use strict";
  /* WhatsApp da Barbershop Corte Show: (21) 99563-4063 */
  var WHATSAPP_BARBEARIA = "5521995634063";

  var UNITS = [
    {id:"divisoria", name:"Rua Divisória, 188",       sub:"Bento Ribeiro"},
    {id:"alfenas",   name:"Rua Alfenas, 404",         sub:"Bento Ribeiro"},
    {id:"savaget",   name:"Rua General Savaget, 14",  sub:"Marechal Hermes"},
    {id:"guajuvira", name:"Rua Guajuvira, 164",       sub:"Marechal Hermes"}
  ];
  var SERVICES = [
    {id:"maquina",    name:"Corte à máquina",            sub:"somente 1 pente"},
    {id:"disfarcado", name:"Corte disfarçado",           sub:"pente + tesoura"},
    {id:"corte-barba",name:"Corte + barba",              sub:"cabelo e barba"}
  ];
  var PLANS = [
    {id:"avulso",       name:"Sem assinatura",        sub:"avulso — valor a confirmar", price:null,  service:null},
    {id:"bronze",       name:"Assinatura Bronze",     sub:"R$ 59,99 · seg a qui",       price:59.99, service:"maquina"},
    {id:"prata",        name:"Assinatura Prata",      sub:"R$ 99,99 · seg a qui",       price:99.99, service:"disfarcado"},
    {id:"ouro",         name:"Assinatura Ouro",       sub:"R$ 159,99 · seg a qui",      price:159.99,service:"corte-barba"},
    {id:"personalizada",name:"Assinatura personalizada",sub:"consultar profissional",   price:null,  service:null}
  ];
  /* Horário de atendimento por dia da semana (0=domingo). null = fechado.
     A confirmar com a loja; assinatura só de segunda a quinta. */
  var HOURS = {0:null,1:[9,20],2:[9,20],3:[9,20],4:[9,20],5:[9,20],6:[9,18]};

  var state = {unit:null, service:null, plan:null, day:null, time:null};

  function $(id){return document.getElementById(id);}
  function money(v){return "R$ " + v.toFixed(2).replace(".","," );}
  function find(list,id){for(var i=0;i<list.length;i++) if(list[i].id===id) return list[i]; return null;}
  function usesPlan(){return state.plan && state.plan!=="avulso";}
  function toast(msg){
    var t=$("toast"); t.textContent=msg; t.classList.add("show");
    clearTimeout(t._h); t._h=setTimeout(function(){t.classList.remove("show");},3400);
  }
  function scrollToBook(){
    document.getElementById("agendar").scrollIntoView({behavior:"smooth",block:"start"});
  }

  /* ---------- opções ---------- */
  function makeOpt(label, sub, pressed, onClick){
    var b=document.createElement("button");
    b.type="button"; b.className="opt"; b.setAttribute("aria-pressed", pressed?"true":"false");
    var t=document.createElement("span"); t.textContent=label; b.appendChild(t);
    if(sub){var s=document.createElement("small"); s.textContent=sub; b.appendChild(s);}
    b.addEventListener("click",onClick);
    return b;
  }
  function renderUnits(){
    var box=$("unitOpts"); box.innerHTML="";
    UNITS.forEach(function(u){
      box.appendChild(makeOpt(u.name, u.sub, state.unit===u.id, function(){
        state.unit = state.unit===u.id ? null : u.id;
        state.time=null; /* agenda muda conforme a unidade */
        renderAll();
      }));
    });
  }
  function renderServices(){
    var box=$("serviceOpts"); box.innerHTML="";
    SERVICES.forEach(function(s){
      box.appendChild(makeOpt(s.name, s.sub, state.service===s.id, function(){
        state.service = state.service===s.id ? null : s.id;
        renderAll();
      }));
    });
  }
  function renderPlans(){
    var box=$("planOpts"); box.innerHTML="";
    PLANS.forEach(function(p){
      box.appendChild(makeOpt(p.name, p.sub, state.plan===p.id, function(){
        state.plan = state.plan===p.id ? null : p.id;
        var chosen=find(PLANS,state.plan);
        if(chosen && chosen.service) state.service=chosen.service;
        /* assinatura é seg–qui: limpa dia fora da regra */
        var d=selectedDate();
        if(usesPlan() && d && (d.getDay()<1 || d.getDay()>4)){ state.day=null; state.time=null; }
        renderAll();
      }));
    });
  }

  /* ---------- dias ---------- */
  var DOW=["dom","seg","ter","qua","qui","sex","sáb"];
  var DOW_FULL=["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];
  var MON=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
  function dayKey(d){return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();}
  function nextDays(){
    var out=[], now=new Date();
    for(var i=0;i<8;i++) out.push(new Date(now.getFullYear(),now.getMonth(),now.getDate()+i));
    return out;
  }
  function renderDays(){
    var box=$("dayOpts"); box.innerHTML="";
    nextDays().forEach(function(d,idx){
      var dow=d.getDay();
      var closed=!HOURS[dow];
      var planBlocked=usesPlan() && (dow<1 || dow>4);
      var disabled=closed||planBlocked;
      var b=document.createElement("button");
      b.type="button"; b.className="opt day";
      b.setAttribute("aria-pressed", state.day===dayKey(d)?"true":"false");
      b.setAttribute("aria-label", DOW_FULL[dow]+", "+d.getDate()+" de "+MON[d.getMonth()]+
        (closed?" — fechado":(planBlocked?" — assinatura só de segunda a quinta":"")));
      var dowEl=document.createElement("span"); dowEl.className="dow";
      dowEl.textContent = idx===0 ? "hoje" : (idx===1 ? "amanhã" : DOW[dow]);
      var num=document.createElement("span"); num.className="dnum"; num.textContent=d.getDate();
      var mon=document.createElement("span"); mon.className="dmon";
      mon.textContent = closed ? "fechado" : (planBlocked ? "só seg–qui" : MON[d.getMonth()]);
      b.appendChild(dowEl); b.appendChild(num); b.appendChild(mon);
      if(disabled) b.disabled=true;
      b.addEventListener("click",function(){
        state.day=dayKey(d); state.time=null; renderAll();
      });
      box.appendChild(b);
    });
    $("dayHint").innerHTML = usesPlan()
      ? "Com assinatura, o atendimento é de <b>segunda a quinta</b>. A agenda abre com 8 dias de antecedência."
      : "A agenda abre com 8 dias de antecedência.";
  }
  function selectedDate(){
    if(!state.day) return null;
    var p=state.day.split("-");
    return new Date(+p[0],+p[1]-1,+p[2]);
  }
  function dayLabel(d){
    var now=new Date();
    var today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    var diff=Math.round((d-today)/86400000);
    var base=DOW_FULL[d.getDay()]+", "+d.getDate()+" de "+MON[d.getMonth()];
    if(diff===0) return "hoje, "+base;
    if(diff===1) return "amanhã, "+base;
    return base;
  }

  /* ---------- horários ---------- */
  /* Ocupados DE EXEMPLO (sem banco de dados): sorteio fixo por unidade+dia+hora,
     só pra mostrar como a agenda fica. Com banco, vem dos agendamentos reais. */
  function hash(str){
    var h=0; for(var i=0;i<str.length;i++){ h=(h*31+str.charCodeAt(i))>>>0; } return h;
  }
  function isBusy(time){
    return hash((state.unit||"sem-unidade")+"|"+state.day+"|"+time)%100 < 30;
  }
  function renderSlots(){
    var box=$("slotOpts"); box.innerHTML="";
    var hint=$("slotHint");
    var d=selectedDate();
    if(!d){ hint.textContent="Escolha o dia primeiro pra ver os horários."; return; }
    var range=HOURS[d.getDay()];
    if(!range){ hint.textContent="Nesse dia a casa fecha — escolha outro dia."; return; }
    var now=new Date();
    var isToday = dayKey(d)===dayKey(now);
    var free=0;
    for(var h=range[0]; h<range[1]; h++){
      [0,30].forEach(function(m){
        var time=(h<10?"0":"")+h+":"+(m===0?"00":"30");
        var past = isToday && (h*60+m) <= (now.getHours()*60+now.getMinutes()+30);
        var busy = !past && isBusy(time);
        var b=document.createElement("button");
        b.type="button"; b.className="opt slot";
        b.setAttribute("aria-pressed", state.time===time?"true":"false");
        var t=document.createElement("span"); t.textContent=time; b.appendChild(t);
        if(past||busy){
          var s=document.createElement("small"); s.textContent=past?"já passou":"ocupado"; b.appendChild(s);
          b.disabled=true;
        } else {
          free++;
          b.addEventListener("click",function(){ state.time=time; renderAll(); });
        }
        box.appendChild(b);
      });
    }
    hint.innerHTML = free===0
      ? "<b>Sem horário livre nesse dia</b> nessa unidade. Tenta outro dia ou outra unidade."
      : "<b>"+free+" horário"+(free>1?"s":"")+" livre"+(free>1?"s":"")+"</b> "+dayLabel(d)+". Horários ocupados de exemplo — com o banco de dados, eles somem de verdade pra todo mundo.";
  }

  /* ---------- resumo ---------- */
  function setSum(id, text, emptyText){
    var el=$(id);
    el.textContent=text||emptyText;
    el.classList.toggle("empty",!text);
  }
  function missing(){
    var m=[];
    if(!state.unit) m.push("a unidade");
    if(!state.service) m.push("o atendimento");
    if(!state.plan) m.push("a assinatura");
    if(!state.day) m.push("o dia");
    if(!state.time) m.push("o horário");
    return m;
  }
  function renderSummary(){
    var u=find(UNITS,state.unit), s=find(SERVICES,state.service),
        p=find(PLANS,state.plan), d=selectedDate();
    setSum("sumUnit", u ? u.name+" — "+u.sub : "", "não escolhida");
    setSum("sumService", s ? s.name : "", "não escolhido");
    setSum("sumPlan", p ? p.name : "", "não escolhida");
    setSum("sumDay", d ? dayLabel(d) : "", "não escolhido");
    setSum("sumTime", state.time ? state.time.replace(":","h") : "", "não escolhido");
    if(p && p.price!==null){
      $("sumTotalLabel").textContent="Plano";
      $("sumTotal").textContent=money(p.price);
    } else if(p && p.id==="personalizada"){
      $("sumTotalLabel").textContent="Plano";
      $("sumTotal").textContent="a consultar";
    } else if(p){
      $("sumTotalLabel").textContent="Avulso";
      $("sumTotal").textContent="a confirmar";
    } else {
      $("sumTotalLabel").textContent="Total";
      $("sumTotal").textContent="—";
    }
    var m=missing();
    $("sumMissing").textContent = m.length ? "Falta escolher: "+m.join(", ")+"." : "Tudo escolhido — é só confirmar abaixo.";
    document.querySelector('[data-chosen="unit"]').textContent = u?u.name:"";
    document.querySelector('[data-chosen="service"]').textContent = s?s.name:"";
    document.querySelector('[data-chosen="plan"]').textContent = p?p.name:"";
    document.querySelector('[data-chosen="day"]').textContent = d?dayLabel(d):"";
    document.querySelector('[data-chosen="time"]').textContent = state.time?state.time.replace(":","h"):"";
    $("step-unit").classList.toggle("done",!!state.unit);
    $("step-service").classList.toggle("done",!!state.service);
    $("step-plan").classList.toggle("done",!!state.plan);
    $("step-day").classList.toggle("done",!!state.day);
    $("step-time").classList.toggle("done",!!state.time);
  }
  function renderAll(){ renderUnits(); renderServices(); renderPlans(); renderDays(); renderSlots(); renderSummary(); }

  /* ---------- atalhos dos cards ---------- */
  document.querySelectorAll("[data-pick-plan]").forEach(function(btn){
    btn.addEventListener("click",function(){
      var p=find(PLANS,btn.getAttribute("data-pick-plan"));
      state.plan=p.id;
      if(p.service) state.service=p.service;
      var d=selectedDate();
      if(d && (d.getDay()<1 || d.getDay()>4)){ state.day=null; state.time=null; }
      renderAll(); scrollToBook();
      toast(p.name+" escolhido — agora a unidade, o dia e o horário.");
    });
  });
  document.querySelectorAll("[data-pick-unit]").forEach(function(btn){
    btn.addEventListener("click",function(){
      state.unit=btn.getAttribute("data-pick-unit");
      state.time=null;
      renderAll(); scrollToBook();
      var u=find(UNITS,state.unit);
      toast("Unidade "+u.name+" ("+u.sub+") escolhida.");
    });
  });

  /* ---------- dados + confirmação ---------- */
  var phone=$("fPhone");
  phone.addEventListener("input",function(){
    var v=phone.value.replace(/\D/g,"").slice(0,11);
    if(v.length>6) v="("+v.slice(0,2)+") "+v.slice(2,7)+"-"+v.slice(7);
    else if(v.length>2) v="("+v.slice(0,2)+") "+v.slice(2);
    else if(v.length>0) v="("+v;
    phone.value=v;
  });
  function validate(){
    var err=$("formErr"); err.classList.remove("show");
    $("fName").classList.remove("invalid"); phone.classList.remove("invalid");
    var m=missing();
    if(m.length){
      var target=!state.unit?"step-unit":(!state.service?"step-service":(!state.plan?"step-plan":(!state.day?"step-day":"step-time")));
      document.getElementById(target).scrollIntoView({behavior:"smooth",block:"center"});
      toast("Falta escolher: "+m.join(", ")+".");
      return false;
    }
    if($("fName").value.trim().length<2){
      $("fName").classList.add("invalid");
      err.textContent="Coloca seu nome pra barbearia saber quem está agendando.";
      err.classList.add("show"); $("fName").focus(); return false;
    }
    if(phone.value.replace(/\D/g,"").length<10){
      phone.classList.add("invalid");
      err.textContent="Confere seu WhatsApp com DDD — é por ele que a barbearia confirma.";
      err.classList.add("show"); phone.focus(); return false;
    }
    return true;
  }
  function messageText(){
    var u=find(UNITS,state.unit), s=find(SERVICES,state.service),
        p=find(PLANS,state.plan), d=selectedDate();
    var lines=[
      "Olá! Quero agendar um horário na Barbershop Corte Show.",
      "",
      "Nome: "+$("fName").value.trim(),
      "Unidade: "+u.name+" — "+u.sub,
      "Atendimento: "+s.name+" ("+s.sub+")",
      "Assinatura: "+p.name+(p.price!==null?" — "+money(p.price)+" (dinheiro ou Pix)":""),
      "Dia: "+dayLabel(d),
      "Horário: "+state.time.replace(":","h")
    ];
    var note=$("fNote").value.trim();
    if(note) lines.push("Observação: "+note);
    lines.push("","Pode confirmar, por favor?");
    return lines.join("\n");
  }
  $("btnConfirm").addEventListener("click",function(){
    if(!validate()) return;
    var url="https://wa.me/"+WHATSAPP_BARBEARIA+"?text="+encodeURIComponent(messageText());
    window.open(url,"_blank","noopener");
    toast("Abrindo seu WhatsApp com a mensagem pronta — é só enviar.");
  });
  $("btnCopy").addEventListener("click",function(){
    if(!validate()) return;
    var text=messageText();
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(function(){toast("Resumo copiado.");},
        function(){toast("Não deu pra copiar aqui — usa o botão do WhatsApp.");});
    } else {
      toast("Não deu pra copiar aqui — usa o botão do WhatsApp.");
    }
  });

  renderAll();
})();
