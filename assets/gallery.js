// Ad gallery: opens a larger view of an ad in a native <dialog>.
const dialog = document.getElementById("lightbox");
const big = document.getElementById("lightbox-img");

if (dialog && big && typeof dialog.showModal === "function") {
  let opener = null;

  document.querySelectorAll(".ad-open").forEach((button) => {
    button.addEventListener("click", () => {
      const thumb = button.querySelector("img");
      big.src = button.dataset.full;
      big.alt = thumb ? thumb.alt : "";
      opener = button;
      dialog.showModal();
    });
  });

  // Close when the backdrop is clicked.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    if (opener) setTimeout(() => opener.focus(), 0);
  });
} else {
  // No <dialog> support: open the image itself instead.
  document.querySelectorAll(".ad-open").forEach((button) => {
    button.addEventListener("click", () => { window.location.href = button.dataset.full; });
  });
}
