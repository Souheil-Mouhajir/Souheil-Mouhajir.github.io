(function () {
  var caption = document.getElementById("caption");
  function describe(book) {
    var title = document.createElement("b");
    title.textContent = book.querySelector(".bt").textContent;
    caption.replaceChildren(title, " " + book.dataset.desc + " ");
    if (book.dataset.meta) {
      var meta = document.createElement("span");
      meta.textContent = book.dataset.meta;
      caption.append(meta);
    }
  }
  var books = document.querySelectorAll(".book");
  books.forEach(function (book) {
    book.addEventListener("mouseenter", function () { describe(book); });
    book.addEventListener("focus", function () { describe(book); });
  });
  if (books.length) describe(books[0]);
})();
