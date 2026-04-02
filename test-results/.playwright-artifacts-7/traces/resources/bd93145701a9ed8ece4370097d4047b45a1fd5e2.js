class TnVed {

  static resultInput;

  static toggle(element) {
    this.getTree(element, '/tnved/tree');
  }

  static modalToggle(element) {
    this.getTree(element, '/tnved/modalTree')
  }

  static getTree(element, path) {
    let li = element.closest('li');
    let childUl = li.querySelector('ul');
    let tnVedCode = li.getAttribute('data-code');
    let formData = new FormData();
    formData.append('tn_ved_code', tnVedCode)

    if (!childUl.children.length) {
      fetch(path, {
        method: 'POST',
        body: formData,
      }).then(function (response) {
        return response.text();
      }).then((html) => {
        childUl.outerHTML = html;
      }).catch((error) => {
        console.log(error)
      });
    } else {

    }
    li.classList.toggle('opened');
  }

  static modalTnVedTree(element) {
    let tnVedPopup = $('#tn-ved-tree-popup');
    let formData = new FormData();
    // formData.append('tn_ved_code', tnVedCode)

    fetch('/tnved/modal', {
      method: 'POST',
      body: formData,
    }).then(function (response) {
      return response.text();
    }).then((html) => {
      if ($(tnVedPopup).length) {
        $(tnVedPopup).remove();
      }

      $('body').append(html);
      $('.loader_background').hide();
      $('#tn-ved-tree-popup').modal('toggle');

      TnVed.resultInput = element.closest('td').querySelector('input');

    }).catch((error) => {
      console.log(error);
    });
  }

  static setTnVedGroupCodeIntoInput(form) {
    if (form.elements['group_code'] !== undefined) {
      TnVed.resultInput.value = form.elements['group_code'].value;
      $('#tn-ved-tree-popup').modal('toggle');
    } else {
      alert('Select HS Group Code');
    }
  }
}