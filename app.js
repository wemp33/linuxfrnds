(() => {
  "use strict";

  // Remove only the unwanted attribution query parameter from the address bar.
  // Keep any unrelated query parameters and the page hash intact.
  try {
    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.get("utm_source") === "chatgpt.com") {
      currentUrl.searchParams.delete("utm_source");
      window.history.replaceState(
        window.history.state,
        document.title,
        currentUrl.pathname + currentUrl.search + currentUrl.hash
      );
    }
  } catch (error) {
    // URL cleanup must never prevent the board from initializing.
  }

  const form = document.getElementById("lookupForm");
  const input = document.getElementById("queryInput");
  const pasteButton = document.getElementById("pasteButton");
  const pasteTail = document.getElementById("pasteTail");
  const searchButton = document.getElementById("searchButton");
  const modeHint = document.getElementById("modeHint");
  const status = document.getElementById("statusMessage");
  const loadingState = document.getElementById("loadingState");
  const results = document.getElementById("resultsSection");
  const threadTitle = document.getElementById("threadTitle");
  const resultPosts = document.getElementById("resultPosts");
  const brand = document.getElementById("brandReset");

  const COMMAND_PLACEHOLDER = "np. find . -type f -name '*.txt'";
  const QUIZ_PLACEHOLDER = "Treść pytania pozostaje ukryta po wklejeniu";
  const ARCHIVE_NOTES = [
    {
      title: "Ścieżki względne i bezwzględne",
      text: "Ścieżka względna jest interpretowana względem bieżącego katalogu roboczego. Ścieżka bezwzględna zaczyna się od katalogu głównego systemu plików."
    },
    {
      title: "Powłoka a program zewnętrzny",
      text: "Część poleceń jest wbudowana w powłokę, a część uruchamia osobny program. Rozróżnienie ma znaczenie dla składni, opcji i dostępności."
    },
    {
      title: "Wersje narzędzi i systemu",
      text: "Opcje i szczegóły działania mogą różnić się między GNU/Linux, BSD i macOS. W razie wątpliwości sprawdź lokalną stronę podręcznika."
    },
    {
      title: "Uprawnienia i właściciel pliku",
      text: "Dostęp do plików zależy od praw użytkownika, grupy, bitów uprawnień i ewentualnych mechanizmów dodatkowych, takich jak ACL."
    },
    {
      title: "Standardowe strumienie",
      text: "Typowe programy korzystają ze standardowego wejścia, wyjścia i strumienia błędów. Przekierowania mogą zmieniać miejsce zapisu tych danych."
    },
    {
      title: "Cytowanie i rozwinięcia",
      text: "Bash wykonuje rozwinięcia zmiennych, wzorców i podstawień przed przekazaniem argumentów programowi. Cudzysłowy wpływają na ten proces."
    },
    {
      title: "Katalog roboczy procesu",
      text: "Proces dziedziczy katalog roboczy z chwili uruchomienia. Zmiana katalogu w jednym terminalu nie zmienia katalogu w innych, niezależnych procesach."
    },
    {
      title: "Dokumentacja lokalna",
      text: "Polecenie man nazwa otwiera lokalną stronę podręcznika, o ile odpowiedni pakiet dokumentacji jest zainstalowany."
    },
    {
      title: "Bezpieczne testowanie",
      text: "Przed uruchomieniem polecenia, które modyfikuje pliki, sprawdź jego argumenty i zakres działania. Szczególną ostrożność zachowaj przy sudo i rekurencji."
    }
  ];

  const MAIN_POST_TITLES = [
    "Notatka główna wątku",
    "Uzupełnienie techniczne",
    "Rejestr odpowiedzi",
    "Wpis referencyjny"
  ];
  const COMMAND_CONTEXTS = [
    "Interpretację polecenia należy odnosić do używanej powłoki, katalogu roboczego i uprawnień. Poniższe objaśnienie opisuje typowe zachowanie; komenda nie jest wykonywana przez tę stronę.",
    "Przed interpretacją wyniku warto ustalić środowisko: powłokę, katalog roboczy oraz poziom uprawnień. Ta notatka opisuje działanie polecenia, nie uruchamia go.",
    "Zachowanie poleceń powłoki zależy czasem od systemu i konfiguracji. W opisie przyjęto typowe środowisko GNU/Linux, o ile treść nie wskazuje inaczej.",
    "Poniższy wpis rozdziela ogólną składnię od skutków zależnych od bieżącego katalogu i uprawnień użytkownika."
  ];
  const QUIZ_CONTEXTS = [
    "W pytaniach wielokrotnego wyboru każdą opcję należy oceniać oddzielnie. Możliwy jest więcej niż jeden poprawny wariant; niepełne dane wymagają zaznaczenia niepewności.",
    "Ocena wariantów wymaga rozpatrzenia każdego z nich osobno. Zestaw odpowiedzi może zawierać kilka poprawnych pozycji.",
    "W tym typie zadania nie należy zakładać pojedynczej odpowiedzi. Każdy wariant otrzymuje osobną ocenę wraz z uzasadnieniem.",
    "Najpierw należy ustalić założenia pytania, a następnie sprawdzić wszystkie podane warianty, również pod kątem niejednoznaczności."
  ];
  const COMMAND_DETAIL_LABELS = ["Szczegóły działania", "Analiza techniczna", "Rozwinięcie polecenia", "Kolejność operacji"];
  const QUIZ_DETAIL_LABELS = ["Analiza wariantów", "Ocena odpowiedzi", "Weryfikacja opcji", "Przegląd wariantów"];
  const CLOSING_LABELS = ["Uwagi i dodatki", "Informacje końcowe", "Przykłady i uwagi", "Dodatkowe ustalenia"];
  const COMMAND_CLOSERS = [
    "Przed uruchomieniem sprawdź argumenty i katalog, na którym polecenie będzie pracować.",
    "W praktyce zweryfikuj ścieżki i uprawnienia przed wykonaniem polecenia.",
    "Dokładny rezultat może zależeć od wersji programu oraz zawartości katalogu.",
    "To objaśnienie jest statyczną notatką; rzeczywisty wynik zależy od środowiska uruchomieniowego."
  ];
  const QUIZ_CLOSERS = [
    "Przy odpowiedziach zależnych od wersji lub założeń należy porównać treść z materiałem źródłowym.",
    "W przypadku niepełnej treści zadania wynik należy traktować jako warunkowy.",
    "Uzasadnienie poszczególnych wariantów znajduje się w poprzednim komentarzu.",
    "W razie rozbieżności sprawdź dokładne brzmienie pytania i definicje używane na zajęciach."
  ];

  const PRE_COMMENT_ARCHIVE_TEXT = [
    "W archiwach systemowych opisy poleceń porządkuje się zwykle według obszaru zastosowania, rodzaju operacji oraz narzędzia, które odpowiada za wykonanie danej czynności. Taki podział ułatwia późniejsze odnalezienie informacji, zwłaszcza gdy podobne zadania można rozwiązać na kilka sposobów. Warto odróżniać samą składnię od zachowania programu w konkretnym środowisku.",
    "Powłoka jest warstwą pośredniczącą pomiędzy użytkownikiem a uruchamianymi programami. Odpowiada za interpretację składni, rozwijanie wyrażeń, przygotowanie argumentów, przekierowanie strumieni oraz sterowanie kolejnością wykonywania poleceń. Dopiero po tych etapach odpowiednie argumenty trafiają do programu zewnętrznego, o ile dana konstrukcja nie jest obsługiwana bezpośrednio przez samą powłokę.",
    "W dokumentacji technicznej istotne jest rozróżnienie pomiędzy zachowaniem gwarantowanym przez składnię, zachowaniem konkretnej implementacji oraz skutkiem zależnym od stanu systemu. Ta sama komenda może zwrócić różne wyniki w zależności od katalogu roboczego, zawartości plików, uprawnień użytkownika, zmiennych środowiskowych i zainstalowanej wersji narzędzia.",
    "Wiersz polecenia może zawierać więcej niż jedną operację. Średniki, operatory warunkowe, potoki, nawiasy i przekierowania wpływają na to, kiedy poszczególne elementy zostaną uruchomione i gdzie trafią dane. Przy analizie złożonych konstrukcji warto czytać wejście od lewej do prawej, uwzględniając priorytet operatorów i kolejność przetwarzania przez powłokę.",
    "Wiele programów systemowych korzysta ze standardowych strumieni wejścia, wyjścia i błędów. Potok przekazuje dane pomiędzy procesami, natomiast przekierowanie może skierować wynik do pliku, dopisać go do istniejącej zawartości albo zmienić źródło danych wejściowych. Szczegóły mają znaczenie szczególnie wtedy, gdy polecenie modyfikuje pliki lub łączy kilka narzędzi.",
    "Uprawnienia są częścią kontekstu wykonania, a nie tylko dodatkiem do składni. Odczyt, zapis, wejście do katalogu i uruchamianie plików zależą od praw dostępu, właściciela, grupy oraz ewentualnych mechanizmów dodatkowych. Uruchomienie programu z podwyższonymi uprawnieniami może zmienić zakres skutków polecenia, dlatego należy odróżniać to, co polecenie próbuje zrobić, od tego, na co pozwoli system.",
    "Warianty narzędzi nie zawsze są identyczne. GNU/Linux, systemy BSD i macOS mogą udostępniać podobne polecenia o odmiennych opcjach lub detalach zachowania. Strony podręcznika man, dokumentacja projektu i pomoc wbudowana w program pozwalają sprawdzić, czy konkretna flaga jest obsługiwana przez daną implementację.",
    "Przy analizie wyników należy oddzielać rezultat możliwy do wywnioskowania z samej składni od informacji, których nie da się ustalić bez dostępu do plików lub bieżącego stanu maszyny. Nazwa pliku nie ujawnia jego zawartości, a ścieżka nie gwarantuje istnienia celu. Dobra notatka techniczna powinna jawnie wskazywać takie granice.",
    "Niektóre operacje są wyłącznie odczytowe, inne zmieniają stan systemu. W szczególności zapis, usuwanie, zmiana uprawnień, uruchamianie usług, wysyłanie sygnałów do procesów i operacje rekurencyjne mogą mieć skutki wykraczające poza pojedynczy terminal. Przed ich wykonaniem warto sprawdzić zakres argumentów i wskazane ścieżki.",
    "Indeks archiwalny grupuje również pojęcia, które często pojawiają się w opisach systemowych: katalog bieżący, ścieżka bezwzględna, deskryptor pliku, kod zakończenia, proces potomny, zmienna środowiskowa i ekspansja wzorca. Znajomość tych terminów pomaga czytać dokumentację i rozumieć komunikaty zwracane przez programy.",
    "Przydatnym nawykiem jest sprawdzanie lokalnej dokumentacji konkretnego narzędzia. Polecenia pomocnicze, takie jak man, --help lub apropos, mogą dostarczyć informacji właściwych dla wersji zainstalowanej na danym komputerze. Dokumentacja online bywa nowsza lub opisuje inną implementację, dlatego nie zawsze jest bezpośrednio zamienna.",
    "Notatki w archiwum mają charakter informacyjny i nie zastępują testu w kontrolowanym środowisku. Przed uruchomieniem nieznanej konstrukcji można rozbić ją na mniejsze części, sprawdzić argumenty i ocenić operacje zapisu. Szczególną uwagę warto zwracać na cudzysłowy, symbole wieloznaczne, przekierowania i ścieżki zawierające spacje."
  ];
  const MAIN_POST_PREVIEWS = [
    "Zbiorczy wpis referencyjny · kontekst, działanie i notatki uzupełniające",
    "Indeks techniczny · uporządkowany zapis zagadnienia i powiązanych informacji",
    "Archiwalna notatka systemowa · wpis główny wraz z komentarzami",
    "Dokumentacja robocza · opis zagadnienia i informacje kontekstowe"
  ];

  let quizMode = false;
  let quizText = "";
  let pasted = false;
  let busy = false;
  const apiUrl = String(window.LINUXFRNDS_API_URL || "").replace(/\/$/, "");

  function setStatus(message, kind) {
    status.textContent = message;
    status.className = "status-message" +
      (kind === "error" ? " error" : kind === "success" ? " success" : "");
    status.hidden = !message;
  }

  function setMode(enabled) {
    quizMode = enabled;
    quizText = "";
    pasted = false;
    input.value = "";
    input.placeholder = enabled ? QUIZ_PLACEHOLDER : COMMAND_PLACEHOLDER;
    pasteButton.classList.toggle("armed", enabled);
    pasteButton.setAttribute("aria-pressed", String(enabled));
    pasteTail.textContent = "···";
    modeHint.innerHTML = enabled
      ? "<b>TRYB: PYTANIE WIELOKROTNEGO WYBORU</b> — wklej treść przez Ctrl+V; zawartość pola pozostanie ukryta"
      : "TRYB: <b>POLECENIE BASH</b> — wyjaśnienie działania komendy";
  }

  function tail3(value) {
    return Array.from(String(value || "").trimEnd()).slice(-3).join("") || "···";
  }

  function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined && text !== null) item.textContent = String(text);
    return item;
  }

  function appendParagraph(parent, text, className) {
    if (typeof text !== "string" || !text.trim()) return;
    parent.appendChild(node("p", className || "", text));
  }

  function appendHeading(parent, text) {
    parent.appendChild(node("h4", "reply-section-heading", text));
  }

  function appendStringList(parent, items) {
    if (!Array.isArray(items) || !items.length) return;
    const list = node("ul", "reply-list-items");
    items.forEach(item => {
      if (typeof item === "string" && item.trim()) {
        list.appendChild(node("li", "", item));
      }
    });
    if (list.childElementCount) parent.appendChild(list);
  }

  function appendWarnings(parent, warnings) {
    if (!Array.isArray(warnings) || !warnings.length) return;
    appendHeading(parent, "Uwagi praktyczne");
    appendStringList(parent, warnings);
  }

  function pick(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function shuffle(items) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function makeArchivePost(index, title, text, main) {
    const details = node("details", "archive-post" + (main ? " main-reference-post" : ""));
    const summary = document.createElement("summary");
    summary.appendChild(node("span", "archive-index", String(index).padStart(2, "0")));

    const identity = node("span", "archive-identity");
    identity.appendChild(node("span", "archive-title", title));
    const teaser = main ? pick(MAIN_POST_PREVIEWS) : String(text || "");
    identity.appendChild(node("span", "archive-preview", teaser));
    summary.appendChild(identity);
    summary.appendChild(node("span", "archive-tag", main ? "REFERENCE NOTE" : "ARCHIVE NOTE"));
    details.appendChild(summary);

    const body = node("div", "archive-post-body");
    if (text) appendParagraph(body, text);
    details.appendChild(body);
    return { details, body };
  }

  function makeReply(number, label, renderBody) {
    const reply = node("article", "reference-reply");
    const header = node("div", "reply-meta");
    header.appendChild(node("span", "reply-number", "COMMENT " + String(number).padStart(2, "0")));
    header.appendChild(node("span", "reply-label", label));
    reply.appendChild(header);

    const body = node("div", "reply-body");
    renderBody(body);
    reply.appendChild(body);
    return reply;
  }

  function appendArchivePosts(data, mode, queryText) {
    const notes = shuffle(ARCHIVE_NOTES);
    const entries = [];
    notes.slice(0, 2).forEach(note => entries.push(note));

    const mainTitle = pick(MAIN_POST_TITLES);
    const mainPost = makeArchivePost(3, mainTitle, "", true);

    const preface = node("section", "pre-comment-archive");
    preface.appendChild(node("div", "pre-comment-archive-heading", pick([
      "NOTATKI WPROWADZAJĄCE / ARCHIWUM SYSTEMOWE",
      "INDEKS DZIAŁU / UWAGI TECHNICZNE",
      "ZBIÓR INFORMACJI / KONTEKST ARCHIWALNY"
    ])));
    const prefaceCopy = node("div", "pre-comment-archive-copy");
    shuffle(PRE_COMMENT_ARCHIVE_TEXT).slice(0, 8).forEach(text => {
      appendParagraph(prefaceCopy, text);
    });
    preface.appendChild(prefaceCopy);
    preface.appendChild(node(
      "div",
      "pre-comment-archive-footer",
      "ARCHIVE INDEX · SYSTEM NOTES · REFERENCE MATERIAL"
    ));
    mainPost.body.appendChild(preface);

    const replies = node("div", "reference-replies");

    if (mode === "command") {
      replies.appendChild(makeReply(1, pick(["Kontekst", "Uwagi wprowadzające", "Punkt wyjścia"]), body => {
        appendParagraph(body, pick(COMMAND_CONTEXTS));
      }));

      replies.appendChild(makeReply(2, "Opis polecenia i przebiegu działania", body => {
        const commandBlock = node("div", "reply-command-code");
        commandBlock.appendChild(node("span", "reply-command-label", "ANALIZOWANE POLECENIE"));
        commandBlock.appendChild(node("code", "", queryText || "(brak treści polecenia)"));
        body.appendChild(commandBlock);

        appendHeading(body, "W skrócie — rezultat tej konkretnej komendy");
        appendParagraph(body, data.summary || "Nie otrzymano krótkiego podsumowania polecenia.");

        appendHeading(body, "Dokładny przebieg wykonania tej komendy");
        appendParagraph(body, data.explanation || "Brak szczegółowego opisu działania. Sprawdź założenia i składnię polecenia.");

        if (Array.isArray(data.steps) && data.steps.length) {
          appendHeading(body, "Etapy wykonania i znaczenie poszczególnych elementów");
          appendStringList(body, data.steps);
        }

        if (Array.isArray(data.warnings) && data.warnings.length) {
          appendHeading(body, "Skutki uboczne i ograniczenia tej komendy");
          appendStringList(body, data.warnings);
        }
      }));

      replies.appendChild(makeReply(3, pick(COMMAND_DETAIL_LABELS), body => {
        const archiveNotes = shuffle(ARCHIVE_NOTES).slice(0, 2);
        archiveNotes.forEach(note => appendParagraph(body, note.text));
        appendParagraph(
          body,
          "Szczegóły działania właściwego polecenia zebrano w komentarzu poprzedzającym tę sekcję."
        );
      }));

      replies.appendChild(makeReply(4, pick(CLOSING_LABELS), body => {
        if (Array.isArray(data.examples) && data.examples.length) {
          appendHeading(body, "Przykłady");
          data.examples.forEach(example => {
            const item = node("div", "reply-example");
            item.appendChild(node("code", "", example.command || ""));
            appendParagraph(item, example.comment || "");
            body.appendChild(item);
          });
        }
        appendWarnings(body, data.warnings);
        appendParagraph(body, data.confidence_note, "reply-confidence");
        appendParagraph(body, pick(COMMAND_CLOSERS));
      }));
    } else {
      const correct = Array.isArray(data.correct_options) ? data.correct_options : [];
      const uniqueCorrect = [...new Set(correct
        .filter(value => typeof value === "string" && value.trim())
        .map(value => value.trim()))];

      replies.appendChild(makeReply(1, pick(["Kontekst pytania", "Uwagi wprowadzające", "Punkt wyjścia"]), body => {
        appendParagraph(body, pick(QUIZ_CONTEXTS));
      }));

      // The visible comments are archival context. The answer key is not printed.
      replies.appendChild(makeReply(2, "Notatka referencyjna", body => {
        const note = pick(ARCHIVE_NOTES);
        appendParagraph(body, note.text);
        appendParagraph(body, "Warto porównywać oznaczenia, nazwy i warunki z dokumentacją właściwą dla używanego systemu.");
      }));

      replies.appendChild(makeReply(3, pick(QUIZ_DETAIL_LABELS), body => {
        const fillerNotes = shuffle(ARCHIVE_NOTES).slice(0, 2);
        fillerNotes.forEach(note => appendParagraph(body, note.text));
      }));

      replies.appendChild(makeReply(4, pick(CLOSING_LABELS), body => {
        if (uniqueCorrect.length) {
          const multiplicityMarker = "·".repeat(Math.max(0, uniqueCorrect.length - 1));
          const firstLabel = uniqueCorrect[0].match(/[A-Za-zĄĆĘŁŃÓŚŹŻ]/);
          const firstLetter = firstLabel ? firstLabel[0].toUpperCase() : "";
          const hiddenOpeningWords = {
            A: "ArchLinux", B: "Bash", C: "Cron", D: "Debian",
            E: "Emacs", F: "Fedora", G: "GNU", H: "Homebrew",
            I: "Init", J: "Journalctl", K: "Kernel", L: "Linux",
            M: "Manjaro", N: "Nano", O: "OpenSSH", P: "POSIX",
            Q: "QEMU", R: "Root", S: "Shell", T: "Terminal",
            U: "Ubuntu", V: "Vim", W: "Wayland", X: "Xorg",
            Y: "YAML", Z: "Zsh"
          };
          const openingWord = hiddenOpeningWords[firstLetter] || "System";
          appendParagraph(
            body,
            multiplicityMarker + " " + openingWord +
              ": wpis archiwalny dotyczący narzędzi, składni i środowiska systemowego."
          );
        } else {
          appendParagraph(body, "Wpis pozostaje niejednoznaczny; potrzebna jest pełna treść zadania.");
        }
        appendParagraph(body, pick(QUIZ_CLOSERS));
      }));
    }

    mainPost.body.appendChild(replies);
    entries.push({ main: true, title: mainTitle, node: mainPost.details });

    notes.slice(2).forEach(note => entries.push(note));

    resultPosts.replaceChildren();
    entries.forEach((entry, index) => {
      if (entry.main) {
        resultPosts.appendChild(entry.node);
      } else {
        const post = makeArchivePost(index + 1, entry.title, entry.text, false);
        resultPosts.appendChild(post.details);
      }
    });
  }

  function renderResult(data, mode, queryText) {
    threadTitle.textContent = data.title || (mode === "quiz" ? "Question review" : "Shell reference");
    appendArchivePosts(data, mode, queryText);
    results.hidden = false;
  }

  function validate(data, mode) {
    if (!data || typeof data !== "object" || data.mode !== mode) {
      throw new Error("Serwer zwrócił odpowiedź w nieprawidłowym formacie.");
    }
    if (!Array.isArray(data.warnings) ||
        !Array.isArray(data.correct_options) ||
        !Array.isArray(data.option_reviews)) {
      throw new Error("Odpowiedź nie spełnia wymaganego formatu danych.");
    }
    if (typeof data.title !== "string" || typeof data.summary !== "string") {
      throw new Error("Brak wymaganych pól odpowiedzi.");
    }
    return data;
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;

    const mode = quizMode ? "quiz" : "command";
    const text = (mode === "quiz" ? quizText : input.value).trim();

    if (!text) {
      setStatus(
        mode === "quiz" ? "Najpierw wklej treść pytania skrótem Ctrl+V." : "Wpisz polecenie do analizy.",
        "error"
      );
      input.focus();
      return;
    }

    if (!apiUrl || apiUrl.includes("YOUR-WORKER-URL")) {
      setStatus("Usługa referencyjna jest chwilowo niedostępna.", "error");
      return;
    }

    busy = true;
    searchButton.disabled = true;
    searchButton.setAttribute("aria-busy", "true");
    results.hidden = true;
    resultPosts.replaceChildren();
    loadingState.hidden = false;
    setStatus("");

    try {
      const response = await fetch(apiUrl + "/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        referrerPolicy: "no-referrer",
        body: JSON.stringify({ mode, text })
      });

      let payload;
      try {
        payload = await response.json();
      } catch (error) {
        throw new Error("Nieczytelna odpowiedź serwera.");
      }

      if (!response.ok) {
        const message = payload && payload.error
          ? payload.error
          : "Błąd serwera (" + response.status + ").";
        throw new Error(message);
      }

      const data = validate(payload, mode);
      renderResult(data, mode, text);
      loadingState.hidden = true;
      results.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      loadingState.hidden = true;
      console.error("[LinuxFrnds] Request failed:", error);
      const detail = error && error.message ? error.message : String(error);
      setStatus("Błąd połączenia: " + detail, "error");
    } finally {
      busy = false;
      searchButton.disabled = false;
      searchButton.removeAttribute("aria-busy");
    }
  }

  pasteButton.addEventListener("click", () => {
    if (busy) return;
    setMode(!quizMode);
    setStatus(
      quizMode
        ? "Tryb pytania aktywny — wklej treść przez Ctrl+V. Tekst nie będzie widoczny w polu."
        : "Tryb polecenia Basha aktywny."
    );
    input.focus();
  });

  // Capture paste at document level, before the browser inserts text into the input.
  // The full question is kept only in memory and never rendered inside the visible field.
  document.addEventListener("paste", event => {
    if (!quizMode || busy) return;
    if (event.target !== input && document.activeElement !== input) return;

    const clipboard = event.clipboardData;
    const pastedText = clipboard
      ? (clipboard.getData("text/plain") || clipboard.getData("text"))
      : "";

    if (typeof pastedText !== "string" || !pastedText.trim()) return;

    event.preventDefault();
    const cleanText = pastedText.trim();

    if (cleanText.length > 5000) {
      quizText = "";
      pasted = false;
      input.value = "";
      pasteTail.textContent = "!!!";
      input.placeholder = "Wklejona treść jest za długa (limit 5000 znaków)";
      setStatus("Treść pytania przekracza limit 5000 znaków. Skróć ją i wklej ponownie.", "error");
      return;
    }

    quizText = cleanText;
    pasted = true;
    input.value = "";
    const tail = tail3(quizText);
    pasteTail.textContent = tail;
    input.placeholder = "Treść przyjęta i ukryta · końcówka: " + tail;
    setStatus("Pytanie przyjęte. Treść pozostaje ukryta; końcówka: „" + tail + "”. Naciśnij Enter.", "success");
  });

  input.addEventListener("input", () => {
    if (quizMode && input.value) {
      input.value = "";
      setStatus("Tryb quizu przyjmuje wyłącznie tekst wklejony przez Ctrl+V po aktywowaniu PST.", "error");
    }
  });

  form.addEventListener("submit", submit);

  document.querySelectorAll("[data-command]").forEach(button => {
    button.addEventListener("click", () => {
      setMode(false);
      input.value = button.getAttribute("data-command") || "";
      setStatus("Przykładowe polecenie dodane do wyszukiwarki.");
      input.focus();
    });
  });

  brand.addEventListener("click", event => {
    event.preventDefault();
    form.reset();
    setMode(false);
    pasteTail.textContent = "···";
    results.hidden = true;
    loadingState.hidden = true;
    resultPosts.replaceChildren();
    threadTitle.textContent = "Shell reference";
    setStatus("");
    window.scrollTo({ top: 0, behavior: "smooth" });
    input.focus();
  });

  form.addEventListener("reset", () => setMode(false));
})();