// Set true only after completing the privacy notice and verifying the sender.
const CRONOPORT_SIGNUPS_ENABLED = false;
if (CRONOPORT_SIGNUPS_ENABLED) {

      window.REQUIRED_CODE_ERROR_MESSAGE = 'Elige un código de país';
      window.LOCALE = 'es';
      
      
          
      
      window.EMAIL_INVALID_MESSAGE = window.SMS_INVALID_MESSAGE = "Introduce una dirección de correo electrónico válida.";

      
      
          
      
      window.REQUIRED_ERROR_MESSAGE = "Debes introducir tu correo electrónico. ";

      window.GENERIC_INVALID_MESSAGE = "Introduce una dirección de correo electrónico válida.";

      
          window.INVALID_NUMBER = "Introduce una dirección de correo electrónico válida.";
      

    
      
          window.INVALID_DATE = "Introduce una fecha válida";
      

      
          window.REQUIRED_MULTISELECT_MESSAGE = 'Selecciona al menos una opción';
      

      window.translation = {
          common: {
              selectedList: '{quantity} lista seleccionada',
              selectedLists: '{quantity} listas seleccionadas',
              selectedOption: '{quantity} seleccionado',
              selectedOptions: '{quantity} seleccionados',
          }
      };

      var AUTOHIDE = Boolean(0);
  
 document.getElementById('notify-closed').hidden=true;
 document.getElementById('notify-live').append(document.getElementById('notify-template').content.cloneNode(true));
 const script=document.createElement('script');script.src='https://sibforms.com/forms/end-form/build/main.js';document.body.append(script);
}
