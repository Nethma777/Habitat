const input = document.getElementById('screen-input');
const message = document.getElementById('screen-message');
const yesterday = 180;
const target = Math.round(yesterday*0.99)
input.addEventListener('input', function() {
    if (input.value === ""){
        message.textContent = "";
        return;         
    }
    console.log('You typed: ', input.value);
    const today =Number(input.value);
    if(today<=target){
        message.textContent = "great, you beat your goal";

    }else if(today<yesterday){
        message.textContent = "better than yesterday, almost at the goal";
    }else{
        message.textContent = "more than yesterday,but tomorrow is a fresh start";
    }

   
});