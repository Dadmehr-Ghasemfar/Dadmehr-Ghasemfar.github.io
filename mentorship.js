let current_slide = 0;
let touch_start_x = 0;
let slide_track = document.getElementById("slideTrack");
let slide_counter = document.getElementById("slideCounter");
let thumb_strip = document.getElementById("thumbStrip");
let thumb_buttons = thumb_strip.querySelectorAll("button");
let number_of_slides = thumb_buttons.length;

function show_slide(index) {
    current_slide = (index + number_of_slides) % number_of_slides;
    slide_track.style.transform = "translateX(-" + (current_slide * 100) + "%)";
    slide_counter.textContent = String(current_slide + 1).padStart(2, "0") + " / " + number_of_slides;

    for (let i = 0; i < number_of_slides; i++) {
        thumb_buttons[i].classList.toggle("active", i == current_slide);
    }

    let active_thumb = thumb_buttons[current_slide];
    thumb_strip.scrollTo({ left: active_thumb.offsetLeft - thumb_strip.clientWidth / 2 + active_thumb.clientWidth / 2, behavior: "smooth" });
}

for (let i = 0; i < number_of_slides; i++) {
    thumb_buttons[i].addEventListener("click", function () {
        show_slide(i);
    });
}

document.getElementById("previousButton").addEventListener("click", function () {
    show_slide(current_slide - 1);
});

document.getElementById("nextButton").addEventListener("click", function () {
    show_slide(current_slide + 1);
});

document.addEventListener("keydown", function (event) {
    if (event.key == "ArrowLeft") {
        show_slide(current_slide - 1);
    }
    if (event.key == "ArrowRight") {
        show_slide(current_slide + 1);
    }
});

slide_track.addEventListener("touchstart", function (event) {
    touch_start_x = event.touches[0].clientX;
});

slide_track.addEventListener("touchend", function (event) {
    let swipe_distance = event.changedTouches[0].clientX - touch_start_x;
    if (swipe_distance > 50) {
        show_slide(current_slide - 1);
    }
    if (swipe_distance < -50) {
        show_slide(current_slide + 1);
    }
});

show_slide(0);
