// Makes the "Suggest a correction" form and its private response sheet in your own Google account.
// Paste into a new project at script.google.com and press Run once. Running it again makes a second form.
function makeForm() {
  const form = FormApp.create('Suggest a correction: Winchester, then and now', true);
  form.setDescription('Seen something wrong or missing on the Winchester Civil War map? Tell us here. Only the first question needs an answer. Every suggestion is checked against historical sources, and the result goes on the map’s Changes page.')
    .setConfirmationMessage('Thank you. Your suggestion will be checked against the sources, and the result will appear on the map’s Changes page. You can close this tab to go back to the map.')
    .setShowLinkToRespondAgain(false);
  form.addParagraphTextItem().setTitle('What should be corrected or added?').setRequired(true);
  const place = form.addTextItem().setTitle('Which battle, place or person is it about?');
  form.addParagraphTextItem().setTitle('How do you know?').setHelpText('A book, a website, a family paper, or something you have seen yourself. If you are not sure, say so.');
  form.addTextItem().setTitle('Your name').setHelpText('Optional.');
  form.addMultipleChoiceItem().setTitle('May we thank you by name on the Changes page?').setChoiceValues(['Yes', 'No']).setHelpText('If you leave this blank, your name stays private.');
  form.addTextItem().setTitle('Your email').setHelpText('Optional, and never published. Only used if we have a question about your suggestion.');

  const sheet = SpreadsheetApp.create('Winchester map: suggested corrections');
  const review = sheet.getSheets()[0].setName('Review');
  review.appendRow(['Received', 'About', 'Suggestion', 'What the sources say', 'Sources', 'Recommendation', 'Decision', 'Result', 'Thank by name']);
  review.setFrozenRows(1); review.getRange('1:1').setFontWeight('bold');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  Logger.log('Done. Form: ' + form.getPublishedUrl());
  Logger.log('Filled in: ' + form.createResponse().withItemResponse(place.createResponse('TEST')).toPrefilledUrl());
  Logger.log('Private sheet: ' + sheet.getUrl());
}
