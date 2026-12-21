let current_slide = 0;
let touch_start_x = 0;
let slide_image = document.getElementById("slideImage");
let slide_video = document.getElementById("slideVideo");
let slide_caption = document.getElementById("slideCaption");
let slide_counter = document.getElementById("slideCounter");
let slide_label = document.getElementById("slideLabel");
let thumb_strip = document.getElementById("thumbStrip");
let thumb_buttons = thumb_strip.querySelectorAll("button");
let number_of_slides = thumb_buttons.length;

function show_slide(index) {
    current_slide = (index + number_of_slides) % number_of_slides;
    let video_source = thumb_buttons[current_slide].dataset.video;
    if (video_source) {
        slide_image.hidden = true;
        slide_video.hidden = false;
        slide_video.src = video_source;
        slide_video.play();
    } else {
        slide_video.pause();
        slide_video.hidden = true;
        slide_image.hidden = false;
        slide_image.classList.add("fading");
    }
    slide_image.src = thumb_buttons[current_slide].dataset.src;
    let caption_text = thumb_buttons[current_slide].dataset.caption;
    if (caption_text) {
        slide_caption.textContent = caption_text;
        slide_caption.hidden = false;
    } else {
        slide_caption.hidden = true;
    }
    slide_image.alt = thumb_buttons[current_slide].getAttribute("aria-label");
    slide_label.textContent = thumb_buttons[current_slide].getAttribute("aria-label");
    slide_counter.textContent = String(current_slide + 1).padStart(2, "0") + " / " + String(number_of_slides).padStart(2, "0");
    for (let i = 0; i < number_of_slides; i++) {
        thumb_buttons[i].classList.toggle("active", i == current_slide);
    }
    let active_thumb = thumb_buttons[current_slide];
    thumb_strip.scrollTo({ left: active_thumb.offsetLeft - thumb_strip.clientWidth / 2 + active_thumb.clientWidth / 2, behavior: "smooth" });
}

slide_image.addEventListener("load", function () {
    slide_image.classList.remove("fading");
});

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

slide_image.addEventListener("touchstart", function (event) {
    touch_start_x = event.changedTouches[0].clientX;
});

slide_video.addEventListener("touchstart", function (event) {
    touch_start_x = event.changedTouches[0].clientX;
});

slide_image.addEventListener("touchend", function (event) {
    let distance = event.changedTouches[0].clientX - touch_start_x;
    if (distance > 50) {
        show_slide(current_slide - 1);
    }
    if (distance < -50) {
        show_slide(current_slide + 1);
    }
});

slide_video.addEventListener("touchend", function (event) {
    let distance = event.changedTouches[0].clientX - touch_start_x;
    if (distance > 50) {
        show_slide(current_slide - 1);
    }
    if (distance < -50) {
        show_slide(current_slide + 1);
    }
});

for (let i = 1; i < number_of_slides; i++) {
    let preload = new Image();
    preload.src = thumb_buttons[i].dataset.src;
}
