window.TarrusApp.printSheet = html => {
document.querySelector('#print').innerHTML = html;
window.print();
};