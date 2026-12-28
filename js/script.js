const ratingForm = document.querySelector(".rating-state");
const ratings = ratingForm.querySelectorAll(".rating-button");
const ratingError = document.querySelector(".rating-error");
const selectedRating = document.querySelector(".selected-rating");
const thankYouContainer = document.querySelector(".thank-you-state");

function clearRatingError() {
  ratingError.textContent = "";
  ratings.forEach((rating) => {
    rating.removeAttribute("aria-invalid");
    rating.removeAttribute("aria-describedby");
  });
}

// Native radio buttons already support Tab, arrow keys and Space.
// Handle the form's submit event for both mouse and keyboard users.
ratingForm.addEventListener("change", clearRatingError);

ratingForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const chosenRating = ratingForm.querySelector('input[name="rating"]:checked');

  if (!chosenRating) {
    ratingError.textContent = "Please select a rating before submitting.";
    ratings.forEach((rating) => {
      rating.setAttribute("aria-invalid", "true");
      rating.setAttribute("aria-describedby", "rating-error");
    });
    ratings[0].focus();
    return;
  }

  clearRatingError();
  selectedRating.textContent = chosenRating.value;
  ratingForm.hidden = true;
  thankYouContainer.hidden = false;

  // Announce the confirmation (including the selected rating) via its named region.
  thankYouContainer.focus();
});
